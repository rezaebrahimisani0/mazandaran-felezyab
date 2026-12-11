import { supabase } from './supabase.js';
const $ = id => document.getElementById(id);
let currentKind = 'products';
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function message(id, text){$(id).textContent=text;}
function showDashboard(show){$('login').classList.toggle('hidden',show);$('dashboard').classList.toggle('hidden',!show);}
async function checkSession(){
 const {data:{session}}=await supabase.auth.getSession();
 if(!session){showDashboard(false);return;}
 const {data:role,error}=await supabase.from('admin_users').select('user_id').eq('user_id',session.user.id).maybeSingle();
 if(error || !role){await supabase.auth.signOut();showDashboard(false);message('login-msg','این حساب دسترسی مدیر ندارد. ابتدا شناسه کاربر را در جدول admin_users ثبت کنید.');return;}
 showDashboard(true); await loadItems();
}
$('login-form').addEventListener('submit',async e=>{e.preventDefault();message('login-msg','در حال ورود...');
 const {error}=await supabase.auth.signInWithPassword({email:$('email').value,password:$('password').value});
 if(error){message('login-msg','ورود انجام نشد: '+error.message);return;} message('login-msg',''); await checkSession();});
$('logout').addEventListener('click',async()=>{await supabase.auth.signOut();showDashboard(false);});
document.querySelectorAll('[data-kind]').forEach(b=>b.addEventListener('click',()=>{currentKind=b.dataset.kind;$('kind').value=currentKind;$('list-title').textContent=currentKind==='products'?'فهرست محصولات':'فهرست مطالب آموزشی';$('form-title').textContent=currentKind==='products'?'افزودن محصول':'افزودن مطلب آموزشی';$('price-wrap').classList.toggle('hidden',currentKind!=='products');clearForm();loadItems();}));
function clearForm(){$('record-id').value='';$('content-form').reset();$('published').checked=true;$('kind').value=currentKind;}
$('reset').addEventListener('click',clearForm);
$('content-form').addEventListener('submit',async e=>{e.preventDefault();message('form-msg','در حال ذخیره...');
 const id=$('record-id').value;
 const payload={title:$('title').value.trim(),description:$('description').value.trim(),image_url:$('image').value.trim()||null,price:currentKind==='products'?($('price').value.trim()||null):null,published:$('published').checked};
 let result;
 if(id) result=await supabase.from(currentKind).update(payload).eq('id',id);
 else result=await supabase.from(currentKind).insert(payload);
 if(result.error){message('form-msg','خطا در ذخیره: '+result.error.message);return;}
 message('form-msg','ذخیره شد.');clearForm();await loadItems();
});
async function loadItems(){
 const {data,error}=await supabase.from(currentKind).select('*').order('created_at',{ascending:false});
 if(error){$('items').innerHTML='';message('list-msg','خطا در دریافت فهرست: '+error.message);return;}
 message('list-msg','');$('items').innerHTML=(data||[]).map(x=>`<div class="item"><div><b>${esc(x.title)}</b><div class="small">${x.published?'منتشرشده':'پیش‌نویس'}</div></div><div class="row" style="flex:0 0 auto"><button class="btn ghost" data-edit="${x.id}">ویرایش</button><button class="btn danger" data-delete="${x.id}">حذف</button></div></div>`).join('')||'<p class="small">هنوز محتوایی ثبت نشده است.</p>';
 $('items').querySelectorAll('[data-edit]').forEach(b=>b.addEventListener('click',()=>{const x=data.find(v=>String(v.id)===b.dataset.edit);$('record-id').value=x.id;$('title').value=x.title||'';$('description').value=x.description||'';$('price').value=x.price||'';$('image').value=x.image_url||'';$('published').checked=!!x.published;window.scrollTo({top:0,behavior:'smooth'});}));
 $('items').querySelectorAll('[data-delete]').forEach(b=>b.addEventListener('click',async()=>{if(!confirm('این محتوا حذف شود؟'))return;const {error}=await supabase.from(currentKind).delete().eq('id',b.dataset.delete);if(error){message('list-msg','خطا در حذف: '+error.message);return;}await loadItems();}));
}
supabase.auth.onAuthStateChange(()=>{checkSession();});
checkSession();
