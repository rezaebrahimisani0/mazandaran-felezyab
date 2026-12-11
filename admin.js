
import { supabase } from './supabase.js';

const $ = id => document.getElementById(id);

let currentKind = 'products';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
}[c]));

function message(id, text) {
  $(id).textContent = text;
}

function showDashboard(show) {
  $('login').classList.toggle('hidden', show);
  $('dashboard').classList.toggle('hidden', !show);
}

// بررسی ورود و دسترسی مدیر
async function checkSession() {
  const { data, error: sessionError } =
    await supabase.auth.getSession();

  if (sessionError) {
    showDashboard(false);
    message('login-msg', 'خطای نشست: ' + sessionError.message);
    return;
  }

  const session = data.session;

  if (!session) {
    showDashboard(false);
    return;
  }

  const { data: role, error } = await supabase
    .from('admin_users')
    .select('user_id')
    .eq('user_id', session.user.id)
    .maybeSingle();

  console.log('ADMIN CHECK:', {
    userId: session.user.id,
    role,
    error
  });

  if (error) {
    showDashboard(false);
    message(
      'login-msg',
      'خطای بررسی دسترسی مدیر: ' + error.message
    );
    return;
  }

  if (!role) {
    showDashboard(false);
    message('login-msg', 'رکورد مدیر برای این حساب پیدا نشد.');
    return;
  }

  message('login-msg', '');
  showDashboard(true);
  await loadItems();
}

// ورود با ایمیل و رمز عبور
$('login-form').addEventListener('submit', async e => {
  e.preventDefault();

  message('login-msg', 'در حال ورود...');

  const { error } = await supabase.auth.signInWithPassword({
    email: $('email').value.trim(),
    password: $('password').value
  });

  if (error) {
    message('login-msg', 'خطای ورود: ' + error.message);
    return;
  }

  await checkSession();
});

// خروج از پنل
$('logout').addEventListener('click', async () => {
  const { error } = await supabase.auth.signOut();

  if (error) {
    message('login-msg', 'خطای خروج: ' + error.message);
    return;
  }

  showDashboard(false);
});

// انتخاب محصولات یا مطالب آموزشی
document.querySelectorAll('[data-kind]').forEach(b => {
  b.addEventListener('click', () => {
    // در دیتابیس نام جدول مطالب آموزشی articles است
    currentKind = b.dataset.kind === 'posts'
      ? 'articles'
      : b.dataset.kind;

    $('kind').value = currentKind;

    $('list-title').textContent =
      currentKind === 'products'
        ? 'فهرست محصولات'
        : 'فهرست مطالب آموزشی';

    $('form-title').textContent =
      currentKind === 'products'
        ? 'افزودن محصول'
        : 'افزودن مطلب آموزشی';

    $('price-wrap').classList.toggle(
      'hidden',
      currentKind !== 'products'
    );

    clearForm();
    loadItems();
  });
});

// پاک کردن فرم
function clearForm() {
  $('record-id').value = '';
  $('content-form').reset();
  $('published').checked = true;
  $('kind').value = currentKind;
}

$('reset').addEventListener('click', clearForm);

// ذخیره محصول یا مطلب آموزشی
$('content-form').addEventListener('submit', async e => {
  e.preventDefault();

  message('form-msg', 'در حال ذخیره...');

  const id = $('record-id').value;

  const payload = {
    title: $('title').value.trim(),
    description: $('description').value.trim(),
    image_url: $('image').value.trim() || null,
    price: currentKind === 'products'
      ? ($('price').value.trim() || null)
      : null,
    published: $('published').checked
  };

  let result;

  if (id) {
    result = await supabase
      .from(currentKind)
      .update(payload)
      .eq('id', id);
  } else {
    result = await supabase
      .from(currentKind)
      .insert(payload);
  }

  if (result.error) {
    message('form-msg', 'خطا در ذخیره: ' + result.error.message);
    return;
  }

  message('form-msg', 'با موفقیت ذخیره شد.');

  clearForm();
  await loadItems();
});

// دریافت فهرست محتوا
async function loadItems() {
  const { data, error } = await supabase
    .from(currentKind)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    $('items').innerHTML = '';
    message('list-msg', 'خطا در دریافت فهرست: ' + error.message);
    console.error('LOAD ITEMS ERROR:', error);
    return;
  }

  message('list-msg', '');

  $('items').innerHTML = (data || []).map(x => `
    <div class="item">
      <div>
        <b>${esc(x.title)}</b>
        <div class="small">
          ${x.published ? 'منتشرشده' : 'پیش‌نویس'}
        </div>
      </div>

      <div class="row" style="flex:0 0 auto">
        <button class="btn ghost" data-edit="${x.id}">
          ویرایش
        </button>

        <button class="btn danger" data-delete="${x.id}">
          حذف
        </button>
      </div>
    </div>
  `).join('') || '<p class="small">هنوز محتوایی ثبت نشده است.</p>';

  // ویرایش محتوا
  $('items').querySelectorAll('[data-edit]').forEach(b => {
    b.addEventListener('click', () => {
      const x = data.find(v => String(v.id) === b.dataset.edit);

      if (!x) return;

      $('record-id').value = x.id;
      $('title').value = x.title || '';
      $('description').value = x.description || '';
      $('price').value = x.price || '';
      $('image').value = x.image_url || '';
      $('published').checked = !!x.published;

      window.scrollTo({
        top: 0,
        behavior: 'smooth'
      });
    });
  });

  // حذف محتوا
  $('items').querySelectorAll('[data-delete]').forEach(b => {
    b.addEventListener('click', async () => {
      if (!confirm('این محتوا حذف شود؟')) return;

      const { error } = await supabase
        .from(currentKind)
        .delete()
        .eq('id', b.dataset.delete);

      if (error) {
        message('list-msg', 'خطا در حذف: ' + error.message);
        return;
      }

      await loadItems();
    });
  });
}

// بررسی تغییر وضعیت ورود
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'SIGNED_OUT' || !session) {
    showDashboard(false);
  } else if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED') {
    setTimeout(() => checkSession(), 0);
  }
});

// بررسی اولیه هنگام باز شدن صفحه
checkSession();
