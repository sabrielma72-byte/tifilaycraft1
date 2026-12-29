// Hakkında sayfasının ilk yazısı. Yönetim panelinden kaydedilince paneldeki yazı kullanılır.
window.ABOUT = `Selam arkadaşlar ben The_Apple1 bu web sitesini ben kendim açtım .Bazılarınız adı <b>Topluluğun Sevilenleri</b> kısmında olmaya bilir bunun 1. bu web sitesini açarken aklımda ztn tum isimleri yazmak yokdu bu yuzden bana gelip benim niye ismim yok demenize gerek yok 2. neden ise orayı tasarlarken sadece kendi tanıdğım ve o an aklıma gelen kişilerin mc adını yazdım bide bilmeyenler için isminizin yanındaki kareye isminizin ilk harfiyle başlayan kareye tıklayınca tiktok hesabınız açılcak açılmazsa bilinki eklememişim her neyse yani demek istediğim bazı kişiler aklıma geldi ama mc adlarını tam hatırlamadığım için koymadım bi diğer neden çok uğraştırıcı ya kim gitcek oraya 30 40 tane ismi tek tek kodluycak q 3. neden ise bilmiyorum canım istedi yrm .
Bu web sitesi hakkında bilmeniz gereken konu web sitesinin <b> web sitesinin arada sırada telefonlarda veya bilgisayarda "Bu Web Sitesi Bulunamadı" veya "Bu Web Sitesi Güvenli Değil" gibi hatalar almanız gayet normal çunku ben roblox dur discordur bu gibi uygulamalara vpn ile giriyorum vpn i açınca da sunucunun dns i kayboluyo ve gozukmemeye yada hata vermeye başlıyor.</b>
Web sitesini asıl açma nedenimde hem tifilaycraftı bi üst seviyeye göturmek için hem de  html,css ve js dillerini ne kadar iyi bildiğimi sınamak için açtım .Sizde boyle bir web sitesi açmak istiyosanız bana soyleyin size domoine nasıl bedava aldıhımı açıklarım ve nasıl yapıcahınızı gostririm 
şimdilik bu kadar aşkolar`;
contentReady.then((content) => {
  const text = content.about?.text ?? window.ABOUT;
  // Sadece <b>...</b> arasını kalın yapar; diğer her şey düz yazı kalır
  const parts = text.split(/<b>([\s\S]*?)<\/b>/);
  document.getElementById('about').replaceChildren(
    ...parts.map((part, i) => (i % 2 ? el('b', { textContent: part }) : part)),
  );
});
