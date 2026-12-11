import { supabase } from './supabase.js';
const safe = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function loadTable(table, target, empty) {
  const el = document.getElementById(target);
  try {
    const { data, error } = await supabase.from(table).select('*').eq('published', true).order('created_at',{ascending:false});
    if (error) throw error;
    if (!data?.length) { el.innerHTML = `<p class="muted">${empty}</p>`; return; }
    el.innerHTML = data.map(x => `<article class="card">${x.image_url ? `<img src="${safe(x.image_url)}" alt="">` : ''}<h3>${safe(x.title)}</h3><p>${safe(x.description)}</p>${x.price ? `<p class="gold">${safe(x.price)}</p>` : ''}</article>`).join('');
  } catch(e) { el.innerHTML = '<p class="muted">برای فعال شدن نمایش آنلاین محتوا، تنظیمات اتصال سایت باید تکمیل شود.</p>'; }
}
loadTable('products','product-list','هنوز محصولی منتشر نشده است.');
loadTable('articles','article-list','هنوز مطلبی منتشر نشده است.');
