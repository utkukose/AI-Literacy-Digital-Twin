import React, { useState, useMemo, useEffect } from "react";
import { Avatar } from "./avatarArt.jsx";
import { AwardImage, artSrc, awardSrc } from "./badgeArt.jsx";
import { langHeaders, openingLang, pickLang, showLang } from "./language.js";
import { THEME_CSS } from "./theme.jsx";
import { CREDITS } from "./credits.js";
import { shareKit } from "./share.jsx";
import { openingKit } from "./opening.jsx";
import { ContestScene, SCENE_CSS, SCENE_KEYS, SCENE_TEXT, closingWords, lessonOf, sceneWords,
         tryLine } from "./contestArt.jsx";

/* ---------------------------------------------------------------------------
   YAZEM admin panel.

   Publishing, review, units, access and reports. Cases are written in the case
   editor, so this panel has no editor.

   Three decisions are visible in the interface because they decide what the
   programme rewards:

     * Reach is shown before publish. Nobody sends a case to an unknown number
       of people.
     * Review is a correction queue over people who are already inside, and
       the wording says so.
     * A unit is closed, never deleted, and the panel says what that means for
       the people still in it.

   Every list comes from the server; sample data stands in when it cannot be
   reached, so the screen also works standalone.
   --------------------------------------------------------------------------- */

const L = {
  tr: {
    app: "Yönetim Paneli",
    tabs: ["Yayın", "Duyurular", "Özel açılış", "E-posta", "Sosyal medya", "Doğru cevaplar", "İnceleme", "Kişiler", "Sorun bildirimleri", "İşaret ve madalya", "Yarışmalar", "Birimler", "Erişim", "Raporlar"],
    mail: {
      newHead: "Yeni e-posta",
      readOnly: "E-postayı yalnızca tam yetkili yöneticiler gönderebilir. Gönderilenleri buradaki listede görebilirsin.",
      subject: "Konu", body: "Metin",
      bodyHint: "Düz metin olarak gider. Altına, kişinin bu e-postayı neden aldığını ve nasıl kapatabileceğini söyleyen satırlar kendiliğinden eklenir. Bağlantı koymamanı öneririz: Platform, beklenmedik bağlantılara güvenmemeyi öğretiyor.",
      subjectEn: "Konu (İngilizce)", bodyEn: "Metin (İngilizce)",
      enHint: "İsteğe bağlı. Arayüzü İngilizce olan kişilere bu sürüm gider. Konu ve metin birlikte yazılır.",
      enHalf: "İngilizce sürümün konusu ve metni birlikte yazılır.",
      chars: "{n}/{max} karakter",
      to: "Kime",
      modes: { all: "Herkes", groups: "Rol ve birime göre", people: "Seçilen kişiler" },
      roles: "Roller",
      role: { student: "Öğrenciler", academic: "Akademik personel", admin_staff: "İdari personel" },
      units: "Birimler",
      unitsHint: "Birim seçmezsen seçilen rollerdeki herkese gider. Bir birim, altındaki birimleri de kapsar.",
      unitFind: "Birim ara",
      find: "Ad, kullanıcı adı ya da e-posta adresiyle ara",
      findNone: "Kimse bulunamadı.",
      peopleHint: "Kutusunu işaretlediğin kişiler seçilir. Arama ve süzgeçlerle bulduğun herkesi tek düğmeyle de ekleyebilirsin. Listede yalnızca kullanımda olan hesaplar yer alır, kapalı ya da askıdaki hesaplara e-posta gitmez.",
      unit: "Birim",
      found: "{n} kişi bulundu", foundOne: "1 kişi bulundu",
      pageAll: "Listede görünenlerin hepsi",
      pickAll: "Bulunan {n} kişinin hepsini seç",
      pickedAll: "{n} kişi seçilenlere eklendi.", pickedAllOne: "1 kişi seçilenlere eklendi.",
      pickedNone: "Bulunanların hepsi zaten seçilmiş.",
      pickCap: "Bir e-posta en çok {max} kişiye gidebilir. Seçim bu sayıda tutuldu.",
      chosen: "Seçilenler: {n} kişi",
      chosenMore: "ve {n} kişi daha",
      clear: "Seçimi temizle",
      mailOff: "E-posta almıyor",
      remove: "Çıkar",
      presetNote: "{who} için yeni e-posta. Alıcıları formun altındaki “Kime” bölümünde değiştirebilirsin.",
      count: "Bu e-posta {n} kişiye gidecek.", countOne: "Bu e-posta 1 kişiye gidecek.",
      countNone: "Seçilenler arasında e-posta gönderilebilecek kimse yok.",
      optedOut: "{n} kişi platformdan e-posta almamayı seçtiği için listede yok.",
      counting: "Sayılıyor…",
      test: "Kendime deneme gönder",
      testSent: "Deneme e-postası adresine gönderildi.",
      testSentEn: "Deneme e-postası Türkçe ve İngilizce olarak adresine gönderildi.",
      send: "Gönder",
      askTitle: "E-posta {n} kişiye gönderilsin mi?", askTitleOne: "E-posta 1 kişiye gönderilsin mi?",
      askBody: "Gönderim arka planda yapılır: Dakikada en çok {minute}, günde en çok {day} ileti. Kalan pay giriş kodlarına ayrılır. Bu hızla yaklaşık {time} sürer. Başladıktan sonra geri alınamaz ama henüz gitmeyenler durdurulabilir.",
      askYes: "Evet, gönder",
      queued: "E-posta {n} kişi için sıraya alındı.", queuedOne: "E-posta 1 kişi için sıraya alındı.",
      list: "Gönderilen e-postalar", none: "Henüz e-posta gönderilmedi.",
      by: "Gönderen: {who}",
      states: { sending: "Gönderiliyor", done: "Bitti", cancelled: "Durduruldu" },
      progress: "{sent}/{total} gönderildi",
      pending: "{n} sırada", failed: "{n} gönderilemedi", skipped: "{n} atlandı",
      cancelled: "{n} durduruldu",
      skippedHelp: "Atlananlar, sırası gelene kadar e-postaları kapatan, hesabını kapatan ya da askıya alınan kişilerdir.",
      stop: "Bekleyenleri durdur",
      stopAsk: "Henüz gitmemiş iletiler durdurulsun mu? Gidenler geri alınamaz.",
      stopYes: "Evet, durdur", stopped: "{n} ileti durduruldu.", stoppedOne: "1 ileti durduruldu.",
      everyone: "Herkes", allUnits: "tüm birimler", people: "{n} seçilen kişi", peopleOne: "1 seçilen kişi",
      pace: "Toplu e-posta dakikada en çok {minute}, günde en çok {day} ileti gönderir. Son 24 saatte {today} ileti gitti, {pending} ileti sırada.",
      hasEn: "İngilizcesi",
      minutes: "{n} dakika", hours: "{n} saat", days: "{n} gün",
      sample: "Örnek veri: Sunucuya bağlanınca gerçek e-postalar görünür, buradan gönderim yapılmaz.",
      demoNote: "Bu, platformun tanıtım sürümü. Formu doldurup e-postanın kaç kişiye gideceğini görebilirsin ama buradan e-posta gönderilmez.",
    },
    // publish
    cases: "Vakalar", unregistered: "Yayına alınmamış vakalar", noCases: "Kayıtlı vaka yok",
    noCasesYet: "Henüz yayımlanmış vaka yok. Vaka Yazımı ekranında yazılan bir vaka incelemeden "
      + "geçince burada hedef kitlesini belirleyip yayımlayabilirsin.",
    audience: "Hedef kitle", roles: { student: "Öğrenci", academic: "Akademik", admin_staff: "İdari" },
    eyebrow: "SDÜ · YAPAY ZEKA OKURYAZARLIĞI", domainExample: "ornek.sdu.edu.tr",
    caseAttempts: "{n} deneme", caseRules: "{n} kural",
    caseLangs: { tr: "Türkçe", en: "İngilizce" }, caseLangsTitle: "Vakanın dilleri: {l}",
    status: { live: "yayında", scheduled: "zamanlandı", archived: "arşivde" },
    today: "bugün", daysAgo: "{n} gün önce",
    targeting: "Hedefleme", everyone: "Kural yok: Hedef kitledeki herkese açılır",
    addRule: "Birim kuralı ekle", include: "Dâhil", exclude: "Hariç",
    subtree: "alt birimlerle", onlyThis: "yalnızca bu birim",
    reach: "Ulaşacağı kişi", reachHint: "Yayımlamadan önce hesaplanır",
    topUnits: "En kalabalık birimler", save: "Hedeflemeyi kaydet", publish: "Yayımla",
    saved: "Kaydedildi", published: "Yayımlandı", notSaved: "Sunucuya ulaşılamadı. Değişiklik kaydedilmedi.",
    socialHead: "Sosyal medya paylaşımları",
    socialLede: "Kişilerin paylaştığı kartların metni, etiketleri ve metinde anılan hesaplar bu bölümden yönetilir. X ve Instagram'da SDÜ'nün ve YAZEM'in kullanıcı adı metne yazılır ve kendiliğinden etikete dönüşür. LinkedIn ve Facebook metne yazılan hesap adını bağlantıya dönüştürmediği için bu iki platformun metnine yalnızca etiket (hashtag) eklenir. Bir değişiklik, kaydedildikten sonra hazırlanan bütün paylaşımlarda yer alır.",
    socialAccountsHead: "X ve Instagram hesapları",
    socialAccount: { sdu: "SDÜ", yazem: "YAZEM" },
    socialPlatform: { linkedin: "LinkedIn", x: "X", instagram: "Instagram", facebook: "Facebook" },
    socialHelp: { x: "Kullanıcı adı", instagram: "Kullanıcı adı" },
    socialPlaceholder: { x: "@kullanici_adi", instagram: "@kullanici.adi" },
    socialAccountNote: "Hesabın bağlantısı yapıştırılırsa kullanıcı adı bağlantıdan alınır. Boş bırakılan hesap metne girmez.",
    socialTags: "Etiketler (hashtag)",
    socialTagsCommon: "Bütün platformlarda",
    socialTagsTr: "Türkçe paylaşımlarda", socialTagsEn: "İngilizce paylaşımlarda",
    socialPlatformTags: "Yalnızca bir platformda",
    socialPlatformTagsHelp: "Bu etiketler, paylaşımın dili ne olursa olsun yalnızca o platformun metnine eklenir. LinkedIn ve Facebook'ta SDÜ ve YAZEM bu yolla anılabilir: Ör. #SüleymanDemirelÜniversitesi #SDÜYAZEM",
    socialTagsHelp: "Her alana boşlukla ayrılmış en çok 6 etiket yazılabilir. Başındaki # işareti yazılmasa da eklenir. Aynı etiket bir metinde bir kez yer alır.",
    socialTexts: "Paylaşım metni",
    socialTextsHelp: "Kartın metni, kazanılanı anlatan cümleyle başlar; ardından merkezi ve platformu anan satır, hesaplar, platformun adresi ve etiketler gelir. Boş bırakılan cümlenin yerine platformun kendi cümlesi kullanılır; kutuda soluk görünen metin odur. Süslü parantez içindeki adlar paylaşım sırasında doldurulur.",
    socialTextKey: {
      level: "Seviye atlama", tier: "Alan seviyesi", mark: "Nadir işaret", medal: "Madalya",
      contest: "Yarışma rozeti", twin: "Dijital ikiz", twin_best: "İkizin en güçlü alanı",
      source: "Merkez ve platform satırı", source_x: "Merkez ve platform satırı (X için kısa)",
    },
    socialWord: { n: "seviyenin numarası", name: "kazanılanın adı", levelName: "seviyenin adı",
                  area: "alanın adı", tier: "alan seviyesi", group: "madalyanın grubu" },
    socialTextUses: "Kullanılabilen: {list}",
    socialTextNone: "Süslü parantez içinde ad almaz.",
    socialSave: "Kaydet", socialSaved: "Kaydedildi. Bundan sonra hazırlanan paylaşımlarda yer alacak.",
    socialUpdated: "Son değişiklik: {d}",
    socialReadOnly: "Bu bölümü tam yetkili yöneticiler ve editörler değiştirebilir.",
    socialPreview: "Önizleme",
    socialPreviewHelp: "Kullanıcının göreceği kart ve metin, örnek bir başarıyla gösterilir. Kaydedilmemiş değişiklikler de önizlemeye yansır.",
    socialPreviewKind: { level: "Seviye", tier: "Alan seviyesi", mark: "Nadir işaret", medal: "Madalya",
                         contest: "Yarışma rozeti", twin: "Dijital ikiz" },
    socialPreviewOpen: "Kullanıcının paylaşım penceresini aç",
    socialPreviewCard: "Örnek paylaşım kartı",
    socialSampleName: "Ad Soyad",
    socialXCount: "X'te {n}/280 karakter",
    socialXOver: "X'in 280 karakterlik sınırı aşılmaktadır. Metni, etiketleri ya da hesap adlarını kısaltabilirsin.",
    socialPreviewLang: { tr: "Türkçe", en: "İngilizce" },
    opHead: "Özel açılış",
    opLede: "Özel günler ya da herkesin bilmesi gereken kritik konular için, platform açıldığında görünen bir pencere hazırlanabilir. Animasyonu, içinde gösterilecek görsel, kime ve ne sıklıkla gösterileceği buradan ayarlanır. Bir ziyarette en çok üç açılış gösterilir; okundu onayı istenenler önce gelir.",
    opNew: "Yeni özel açılış", opEdit: "Açılışı düzenle",
    opTitle: "Başlık", opBody: "Metin", opBodyHint: "İsteğe bağlı. Satır başları korunur.",
    opEnglish: "İngilizce sürüm", opTitleEn: "Başlık (İngilizce)", opBodyEn: "Metin (İngilizce)",
    opEnHint: "İsteğe bağlı. Arayüzü İngilizce olan kişiler bu sürümü görür; yazılmazsa Türkçesi gösterilir.",
    opChars: "{n}/{max} karakter",
    opAnimation: "Animasyon",
    opAnimations: { confetti: "Konfeti", fireworks: "Havai fişek", petals: "Gül yaprakları", snow: "Kar",
                    light: "Işık halkası", remembrance: "Anma", alert: "Kritik uyarı" },
    opAnimationHelp: {
      confetti: "Renkli kâğıtlar yağar. Kutlamalar ve sevindirici haberler için.",
      fireworks: "Gece göğünde havai fişekler patlar. 29 Ekim gibi bayramlar ve büyük kutlamalar için.",
      petals: "Gül yaprakları süzülerek düşer. Isparta'ya ve bahara yakışır.",
      snow: "Kar taneleri yavaşça yağar. Yeni yıl ve kış günleri için.",
      light: "Görselin çevresinde bir ışık halkası döner, yıldızlar parlar. Ödüller ve onurlandırmalar için.",
      remembrance: "Koyu, sade ve ağır bir açılış; hareket yok denecek kadar azdır. 10 Kasım gibi anma günleri ve yas için.",
      alert: "Kırmızı çerçeveli, dikkat çeken bir bildirim. Kritik duyurular ve uyarılar için.",
    },
    opPalette: "Renkler",
    opPalettes: { festive: "Renkli", flag: "Kırmızı ve beyaz", brand: "Platformun renkleri", gold: "Altın" },
    opImage: "Görsel",
    opImageHint: "Animasyonun ortasında gösterilir. PNG, JPEG ya da WebP biçiminde olabilir; tarayıcıda uzun kenarı en çok 1200 piksel olacak biçimde küçültülerek gönderilir.",
    opImagePick: "Görsel seç", opImageChange: "Görseli değiştir", opImageRemove: "Görseli kaldır",
    opImageWaiting: "Görsel, açılış kaydedildiğinde yüklenecek.",
    opImageGone: "Görsel, açılış kaydedildiğinde kaldırılacak.",
    opAlt: "Görselin açıklaması", opAltEn: "Görselin açıklaması (İngilizce)",
    opAltHint: "Ekran okuyucular görselin yerine bu açıklamayı okur.",
    opButton: "Düğme ve bağlantı", opLink: "Bağlantı",
    opLinkHint: "İsteğe bağlı. https:// ile başlayan bir adres ya da platformun bir ekranı için # ile başlayan adresi yazılabilir: Ör. #yarisma, #kampus",
    opButtonTr: "Düğmenin adı", opButtonEn: "Düğmenin adı (İngilizce)",
    opAudience: "Kime gösterilsin",
    opAudiences: { everyone: "Herkes (giriş yapmamış ziyaretçiler dâhil)", signed_in: "Giriş yapan herkes",
                   groups: "Rol ve birime göre", people: "Seçilen kişiler" },
    opRoles: "Roller", opUnits: "Birimler",
    opUnitsHint: "Birim seçilmezse seçilen rollerdeki herkese gösterilir. Bir birim, altındaki birimleri de kapsar. Kişiler sayıldıkları birimle yer alır, ek birimler hesaba katılmaz.",
    opPeopleHint: "Kutusunu işaretlediğin kişiler seçilir. Listede yalnızca kullanımda olan hesaplar yer alır.",
    opReach: "Şu an {n} kişiye gösterilir.", opReachOne: "Şu an 1 kişiye gösterilir.",
    opReachNone: "Şu an bu seçime uyan kimse yok.",
    opReachVisitors: "Giriş yapmamış ziyaretçiler de bunlara eklenir.",
    opRepeat: "Ne sıklıkla",
    opRepeats: { once: "Her kişiye bir kez", daily: "Günde bir kez", every_visit: "Her ziyarette" },
    opConfirm: "“Okudum” onayı iste",
    opConfirmHint: "Pencere yalnızca “Okudum” düğmesiyle kapanır. Kişi onaylayana kadar her ziyarette gösterilir, onayladıktan sonra gösterilmez.",
    opWhen: "Ne zaman", opStart: "Başlangıç", opEnd: "Bitiş",
    opWhenHint: "Başlangıç boş bırakılırsa açılış hemen başlar. Bitiş boş bırakılırsa kapatılana kadar gösterilir.",
    opActive: "Etkin", opActiveHint: "Etkin olmayan açılış kaydedilir ama kimseye gösterilmez.",
    opSave: "Kaydet", opPreview: "Tam ekran önizle", opCancel: "Vazgeç",
    opSaved: "Kaydedildi.", opAdded: "Açılış eklendi.",
    opList: "Açılışlar", opNone: "Henüz özel açılış yok.",
    opStates: { live: "yayında", scheduled: "planlandı", ended: "bitti", off: "kapalı" },
    opSeen: "{n} kişi gördü", opSeenOne: "1 kişi gördü", opConfirmed: "{n} kişi onayladı",
    opConfirmedOne: "1 kişi onayladı", opVisitors: "{n} ziyaretçi gösterimi",
    opVisitorsOne: "1 ziyaretçi gösterimi",
    opFromTo: "{from} – {to}", opOpenEnd: "{from} itibarıyla, bitişi yok",
    opEditBtn: "Düzenle", opShow: "Önizle", opOff: "Kapat", opOn: "Etkinleştir", opRemove: "Sil",
    opRemoveAsk: "Bu açılış ve kimlerin gördüğüne ilişkin kayıtlar silinsin mi?",
    opRemoveYes: "Evet, sil", opRemoved: "Açılış silindi.",
    opPreviewHead: "Önizleme", opPreviewHint: "Kaydedilmemiş değişiklikler de önizlemeye yansır.",
    opPreviewLang: { tr: "Türkçe", en: "İngilizce" },
    opReadOnly: "Özel açılışları tam yetkili yöneticiler ve editörler ekleyip değiştirebilir.",
    opAudienceShort: { everyone: "Herkes", signed_in: "Giriş yapanlar", people: "{n} seçilen kişi",
                       peopleOne: "1 seçilen kişi" },
    opUnitsShort: "{n} birim", opAllUnits: "tüm birimler",
    opConfirmShort: "okundu onayı",
    opSample: "Örnek veri: Sunucuya bağlanınca gerçek açılışlar görünür, buradan kaydedilmez.",
    excludeWins: "Kurallar çakışırsa hariç kuralı geçerli olur.",
    importAll: "Hepsini yayına al",
    importConfirm: "{n} vaka şimdi yayına alınacak. Her vaka, kartında görünen gruplara "
      + "kapanış tarihi olmadan açılır. Hedeflemeyi sonra her vaka için ayrı ayrı değiştirebilirsin.",
    importYes: "Evet, yayına al", cancel: "Vazgeç",
    imported: "{n} vaka yayına alındı.", importFailed: "{n} vaka yayına alınamadı:",
    languagesAdded: "{n} vakanın dil sürümleri güncellendi.",
    // choosing which case files to publish, and when
    unregisteredWhat: "Yayına alınacak vakaları kartlarından seç ya da kimlik listesini yapıştır. "
      + "Her kartta vakanın açılacağı gruplar görünür. Grup düğmelerine tıklayarak bunları vaka vaka "
      + "değiştirebilirsin.",
    unregisteredWhatPlain: "Yayına alınacak vakaları işaretle ya da kimlik listesini yapıştır. "
      + "Her vaka, dosyasında belirtilen hedef kitleye açılır.",
    pasteHead: "Kimlik listesiyle seçim",
    kindLabel: "Tür", kindAll: "Bütün türler", areaLabel: "Alan", areaAll: "Bütün alanlar",
    groupLabel: "Hedef kitle", groupAll: "Bütün gruplar", onlyChosen: "Yalnızca seçilenler",
    // the groups a case opens to, chosen on its card or for all the chosen ones
    groupsOfCase: "{title}: Açılacağı gruplar", groupsOne: "Vaka en az bir gruba açık olmalı.",
    groupsUndo: "Geri al", groupsUndoTitle: "Vaka, dosyasında yazan gruplara açılır.",
    groupsHead: "Seçilen vakaların hedef kitlesi",
    groupsWhat: "Grupları işaretleyip “Seçilenlere uygula” düğmesine bastığında seçili bütün vakalar "
      + "bu gruplara açılır.",
    groupsApply: "Seçilenlere uygula", groupsFiles: "Dosyalardaki gruplara döndür",
    groupsApplied: "{n} vakanın hedef kitlesi değiştirildi.",
    groupsBack: "Seçilen vakalar yeniden dosyalarında yazan gruplara açılacak.",
    groupsSum: "Gruplara göre vaka sayısı:",
    // the units the chosen cases are published with
    unitsHead: "Seçilen vakaların birimleri",
    unitsNone: "Birim eklenmezse seçilen vakalar gruplarındaki herkese açılır. Eklenen birim "
      + "kuralları, yayına alınan bütün seçili vakalara uygulanır.",
    unitsSome: "Bu kurallar, yayına alınan bütün seçili vakalara uygulanır. Yayından sonra bir "
      + "vakanın kuralları vaka listesinden değiştirilebilir.",
    unitsSum: "Birim kuralları:",
    unitsNotAll: "Birim kuralları yalnızca seçilen vakalar yayına alınırken uygulanır.",
    unitPeople: "{n} kişi", ruleDrop: "Kuralı kaldır",
    // a new code for an administrator whose session is too old for the panel
    reauthHead: "Yeniden doğrulama",
    reauthWhat: "Güvenlik için yönetim paneli, kodla sisteme girişin üzerinden 12 saat geçince "
      + "yeni bir kod ister. Kod üniversite e-posta adresine gönderilir. Platformun geri kalanı "
      + "bu sırada açık kalır.",
    reauthSend: "Kod gönder", reauthSent: "Kod üniversite e-posta adresine gönderildi. 15 dakika geçerli.",
    reauthSentId: "{id} numaralı talebin kodu üniversite e-posta adresine gönderildi. 15 dakika geçerli, yalnızca en son istenen kod çalışır.",
    reauthCode: "E-postadaki altı haneli kod", reauthVerify: "Doğrula", reauthAgain: "Yeni kod gönder",
    stateLabel: "Durum", stateAll: "Bütün durumlar",
    stateNames: { live: "Yayında", scheduled: "Zamanlandı", archived: "Arşivde" },
    listNone: "Süzgece uyan vaka yok.",
    pasteLabel: "Kimlikleri yapıştır", pastePlaceholder: "Vaka kimlikleri, her satıra bir tane ya da boşlukla ayrılmış",
    pasteApply: "Yapıştırılanları seç", pasteDone: "{n} vaka seçildi.",
    pasteUnknown: "Yayına alınmamış vakalar arasında bulunamayanlar: {keys}",
    findLabel: "Ara", findPlaceholder: "Başlık ya da kimlik",
    chooseShown: "Görünenleri seç", clearChosen: "Seçimi temizle", chosenCount: "{n} vaka seçili",
    opensLabel: "Açılış", closesLabel: "Kapanış",
    opensHint: "Boş bırakırsan vakalar hemen açılır.",
    closesHint: "Boş bırakırsan vakalar açık kalır. Kapanan vakanın doğru cevapları bitirenlere açıklanır.",
    publishChosen: "Seçilenleri yayına al",
    chosenConfirm: "{n} vaka yayına alınacak. Açılış: {opens}. Kapanış: {closes}.",
    opensNow: "hemen", closesNever: "yok",
    chosenDone: "{n} vaka yayına alındı.", chosenOpens: "Açılış: {opens}.",
    alreadyOut: "Zaten yayında olanlar: {keys}", notOnDisk: "Dosyası bulunamayanlar: {keys}",
    closeBeforeOpen: "Kapanış, açılıştan sonra olmalı.", closePast: "Kapanış zamanı geçmiş olamaz.",
    typeNames: { core: "Temel", weekly: "Haftalık", open: "Açık" }, everyoneShort: "Herkes",
    minutesShort: "dk",
    shownNone: "Arama ve süzgeçlere uyan vaka yok.",
    // when a published case opens and closes
    datesHead: "Açılış ve kapanış",
    datesWhat: "Kapanış boş kalırsa vaka açık kalır. Kapanış zamanı gelince vaka arşive geçer "
      + "ve doğru cevapları bitirenlere açıklanır.",
    saveDates: "Tarihleri kaydet", datesSaved: "Tarihler kaydedildi.",
    publishNow: "Şimdi yayımla",
    // the case's picture
    picHead: "Temsili görsel", picNone: "Bu vakanın görseli yok.",
    picUpload: "Görsel yükle", picReplace: "Görseli değiştir", picRemove: "Yüklenen görseli kaldır",
    picBank: "Depodaki görsel", picUploaded: "Panelden yüklenen görsel",
    picBankBack: "Kaldırırsan depodaki görsel geri gelir.",
    picHint: "PNG, JPEG ya da WebP, en çok 5 MB. Görsel 3:2 oranında kırpılır, en çok 1200 × 800 piksele küçültülür ve içindeki konum gibi bilgiler silinir.",
    picWorking: "Görsel hazırlanıyor…", picDone: "Görsel yüklendi.", picRemoved: "Yüklenen görsel kaldırıldı.",
    picType: "Yalnızca PNG, JPEG ya da WebP biçiminde bir görsel seçebilirsin.",
    picTooBig: "Görsel en çok 5 MB olabilir.", picTooSmall: "Görsel en az 300 × 200 piksel olmalı.",
    picUnreadable: "Bu görsel açılamadı. Başka bir dosya dene.",
    bulkHead: "Toplu görsel yükleme",
    bulkWhat: "Dosya adı vaka kimliğiyle aynı olan her görsel kendi vakasına yüklenir, örneğin gvn-03-gece-gelen-onay-istekleri.png. Var olan görsel yenisiyle değişir.",
    bulkChoose: "Görselleri seç", bulkProgress: "{done}/{n} görsel yüklendi",
    bulkDone: "{n} görsel yüklendi.", bulkUnmatched: "Hiçbir vakayla eşleşmeyen dosyalar",
    bulkFailed: "Yüklenemeyen görseller",
    // announcements
    newsNew: "Yeni duyuru", newsEdit: "Duyuruyu düzenle",
    newsTitle: "Başlık", newsBody: "Metin",
    newsBodyHint: "Düz metin olarak görünür, satır başları korunur.",
    newsTitleEn: "İngilizce başlık (isteğe bağlı)", newsBodyEn: "İngilizce metin (isteğe bağlı)",
    newsEnHint: "İngilizce arayüzde bu başlık ve metin görünür, ikisi birlikte yazılır. Boş bırakılırsa İngilizce arayüzde de Türkçesi görünür.",
    newsEnHalf: "İngilizce başlık ve metin birlikte yazılmalı.",
    newsPreviewEn: "İngilizce önizleme", newsHasEn: "İngilizcesi",
    newsLink: "Bağlantı (isteğe bağlı)", newsLinkHint: "Yalnızca https:// ile başlayan adresler kabul edilir.",
    newsAudience: "Kimler görsün?",
    newsAudiences: { public: "Herkes (giriş sayfasında da görünür)",
                     members: "Giriş yapan herkes", student: "Yalnızca öğrenciler",
                     staff: "Yalnızca personel (akademik ve idari)" },
    newsAudienceShort: { public: "Herkes", members: "Giriş yapanlar", student: "Öğrenciler",
                         staff: "Personel" },
    newsStart: "Başlangıç", newsStartHint: "Boş bırakırsan hemen yayımlanır.",
    newsEnd: "Bitiş", newsEndHint: "Boş bırakırsan sen kaldırana kadar görünür.",
    newsPlace: "Etkinliğin yeri (isteğe bağlı)", newsPlaceNone: "Haritada gösterme",
    newsPlaceHint: "Bir yer seçersen etkinlik, duyuru yayında kaldığı sürece haritada o yerde görünür.",
    newsEvent: "Etkinliğin zamanı",
    newsEventHint: "Etkinlik başladıktan üç saat sonra haritadan kalkar.",
    newsPublish: "Yayımla", newsSave: "Değişikliği kaydet", newsCancel: "Vazgeç",
    newsPreview: "Önizleme", newsList: "Duyurular", newsNone: "Henüz duyuru yok.",
    newsStates: { live: "Yayında", scheduled: "Zamanlandı", ended: "Süresi doldu" },
    newsEditBtn: "Düzenle", newsDelete: "Sil",
    newsDeleteAsk: "Bu duyuru silinsin mi? Silinen duyuru kimseye görünmez, yalnızca yönetim kaydında kalır.",
    newsDeleteYes: "Evet, sil",
    newsAdded: "Duyuru yayımlandı.", newsUpdated: "Değişiklik kaydedildi.", newsDeleted: "Duyuru silindi.",
    newsReadOnly: "Duyuruları tam yetkili yöneticiler ve editörler yayımlayabilir.",
    newsFromTo: "{from} – {to}", newsOpenEnd: "{from} tarihinden kaldırılana kadar",
    newsChars: "{n}/{max}",
    // marks and medals
    awIntro: "Rozette seviyenin ve alan seviyelerinin yanında nadir işaretler ve madalyalar yer alır. Platformla gelen altı nadir işaret kendi koşullarıyla kazanılır. Buradan yeni nadir işaretler ve Süper, Mega, Ultra madalyalar ekleyebilirsin. Bir koşul seçersen platform onu karşılayan herkese kendiliğinden verir. Elle vermeyi seçersen kime verileceğine yönetim karar verir.",
    awNew: "Yeni işaret ya da madalya", awEdit: "Düzenle",
    awGroup: "Grup",
    awGroups: { marks: "Nadir işaret", super: "Süper Madalya", mega: "Mega Madalya",
                ultra: "Ultra Madalya" },
    awGroupsMany: { marks: "Nadir işaretler", super: "Süper Madalyalar", mega: "Mega Madalyalar",
                    ultra: "Ultra Madalyalar" },
    awName: "Adı", awNameEn: "İngilizce adı (isteğe bağlı)",
    awWhat: "Nasıl kazanıldığı", awWhatEn: "İngilizce açıklaması (isteğe bağlı)",
    awWhatHint: "Kullanıcılar rozetlerinde bunu okur. Koşulu açık bir dille anlat.",
    awSuggest: "Açıklamayı koşuldan yaz", awRuleLabel: "Koşul",
    awRule: "Nasıl kazanılır?",
    awKinds: { manual: "Yönetimin elle vermesi", cases: "Belirli sayıda vakanın bitirilmesi",
               case: "Belirli bir vakanın bitirilmesi", area: "Alan seviyesine ulaşılması",
               level: "Seviyeye ulaşılması", streak: "Art arda haftalarda vaka bitirilmesi",
               calibration: "Kendini tanıma puanının tutturulması", points: "Toplam puana ulaşılması" },
    awCount: "Vaka sayısı", awCase: "Vaka", awPerfect: "Bütün adımları doğru cevaplanmış olmalı",
    awArea: "Alan", awAnyArea: "Herhangi bir alan", awTier: "Alan seviyesi", awAreas: "Kaç alanda",
    awLevel: "Seviye", awWeeks: "Kaç hafta art arda", awBrier: "Kendini tanıma puanı en çok",
    awAnswers: "En az kaç cevapta", awPoints: "Puan",
    awTiers: ["Temel", "Sağlam", "Usta"],
    awLevels: { 2: "Uygulayıcı", 3: "Denetleyen", 4: "Yetkin", 5: "Rehber" },
    awDims: { prompt_design: "Görev ve Prompt Tasarımı", verification: "Doğrulama ve Halüsinasyon Tespiti",
              integrity: "Atıf ve Akademik Dürüstlük", privacy: "Veri Mahremiyeti",
              manipulation: "Manipülasyon Direnci", op_security: "Kurumsal Bilgi Güvenliği",
              boundaries: "Sınır ve Yanlılık Bilinci" },
    awActive: "Kazanılabilir", awActiveHint: "Kapalıyken kimse kazanamaz. Kazanmış olanlar korur.",
    awAdd: "Ekle", awSave: "Değişikliği kaydet", awCancel: "Vazgeç",
    awAdded: "Eklendi.", awUpdated: "Değişiklik kaydedildi.", awDeleted: "Silindi.",
    awChecking: "Koşulu şimdiden karşılayanlara birkaç dakika içinde verilecek.",
    awPic: "Görsel", awPicHint: "PNG, JPEG ya da WebP, en çok 5 MB. Görsel kare olarak kırpılır, en çok 512 × 512 piksele küçültülür ve içindeki konum gibi bilgiler silinir. Görsel yüklemezsen grubun görseli kullanılır.",
    awPicChoose: "Görsel seç", awPicChange: "Başka görsel seç", awPicDrop: "Seçilen görseli kaldır",
    awPicWith: "Seçtiğin görsel, işaret ya da madalya eklenince yüklenir.",
    awPicFailed: "Eklendi, ancak görsel yüklenemedi: {e} Görseli aşağıdan yeniden yükleyebilirsin.",
    awGroupEmpty: "Bu grupta henüz madalya yok.", awAddIn: "{group} ekle",
    awPicTooSmall: "Görsel en az 96 × 96 piksel olmalı.",
    awPicUpload: "Görsel yükle", awPicReplace: "Görseli değiştir", awPicRemove: "Görseli kaldır",
    awPicDone: "Görsel yüklendi.", awPicRemoved: "Görsel kaldırıldı.",
    awList: "Platformdaki işaret ve madalyalar",
    awBuiltIn: "Platformla gelir", awOn: "Açık", awOff: "Kapalı",
    awHolders: "{n} kişide", awByHand: "{n} kişiye elle verildi",
    awHoldersBtn: "Kazananlar", awEditBtn: "Düzenle", awDeleteBtn: "Sil",
    awDeleteAsk: "Bu silinsin mi? Henüz kimse kazanmadığı için platformdan kalkar, yalnızca yönetim kaydında kalır.",
    awDeleteYes: "Evet, sil", awCantDelete: "Kazananı olduğu için silinemez. Kapatabilirsin.",
    awReadOnly: "İşaret ve madalyaları tam yetkili yöneticiler ve editörler ekler.",
    awNoHolders: "Henüz kimsede yok.", awWithCase: "{c} vakasıyla", awGiven: "elle verildi",
    awMore: "Son {n} kişi gösteriliyor.",
    awGrantHead: "Elle verme", awGrantFind: "Kullanıcı adı ya da adla ara",
    awGrantBtn: "Ver", awGranted: "Verildi.", awRevoke: "Geri al", awRevoked: "Geri alındı.",
    awGrantOnlyFull: "Elle vermeyi ve geri almayı tam yetkili yöneticiler yapar.",
    awBuiltInNote: "Platformla gelen işaretler yalnızca koşulları karşılanınca kazanılır.",
    awR: { manual: "Yönetim tarafından verilir.", cases: "{n} vakanın bitirilmesi.",
           case: "{c} vakasının bitirilmesi.", casePerfect: "{c} vakasının bütün adımlarının doğru cevaplanması.",
           areaAny: "{k} alanda en az {tier} seviyesine ulaşılması.",
           areaOne: "{area} alanında {tier} seviyesine ulaşılması.",
           level: "{name} seviyesine ({n}. seviye) ulaşılması.",
           streak: "{n} hafta art arda, her hafta en az bir vakanın bitirilmesi.",
           calibration: "En az {n} cevapta kendini tanıma puanının {b} ya da altında tutulması.",
           points: "Toplamda {n} puana ulaşılması." },
    // correct answers
    ruleHead: "Doğru cevaplar ne zaman açıklansın?",
    ruleWhat: "Bir vakanın doğru cevapları, aşağıdaki iki koşul birlikte sağlandığında o vakayı "
      + "bitiren herkese açıklanır. Kapanış tarihi geçen vakanın cevapları kendiliğinden açıklanır. "
      + "Açıklanan cevaplar bir daha gizlenmez. Bir vakanın cevaplarını gizli tutmak istersen aşağıdaki listede “Gizli tut” düğmesini kullan.",
    minAnswers: "En az kaç kişi bitirmiş olsun",
    minShare: "Vakanın ulaştığı kişilerin en az yüzde kaçı bitirmiş olsun",
    saveRule: "Kuralı kaydet", ruleSaved: "Kural kaydedildi",
    revealCases: "Vakalar",
    revealState: { saturation: "açıklandı, eşik aşıldı", closed: "açıklandı, vaka kapandı",
                   manual: "elle açıklandı", held: "gizli tutuluyor", none: "açıklanmadı" },
    finishedOf: "{f} / {r} kişi bitirdi",
    openNow: "Şimdi açıkla", holdClosed: "Gizli tut", backToRule: "Kurala bırak",
    // review
    queue: "İnceleme listesi", empty: "Liste boş",
    queueNote: "Listedeki kişiler platformu kullanmaya devam eder. Burada yalnızca bir yöneticinin bakıp gerekirse düzelteceği kayıtlar yer alır.",
    reasons: {
      unknown_domain: "Bilinmeyen alan adı", name_implausible: "Ad şüpheli",
      unit_change: "Birim değişikliği", duplicate_suspect: "Mükerrer kayıt şüphesi",
      reported: "Bildirildi", fast_finish: "Olağan dışı hızlı çözüm",
    },
    resolve: "Düzeltildi", dismiss: "Kapat", moveTo: "Birime taşı", inQueue: "kayıt",
    fastLine: "{time} içinde bitirdi, tahmini süre {minutes} dk · {right}/{steps} adım doğru",
    fastFine: "Sorun yok",
    voidAction: "Denemeyi geçersiz say", voidConfirm: "Geçersiz say",
    voidWhat: "Denemenin puanı ve kişinin ikizine etkisi geri alınır, vaka da yeniden çözülemez. Yazdığın gerekçe kişiye vaka ekranında gösterilir. Gerekirse kararı kişinin geçmişinden geri alabilirsin.",
    voidReason: "Gerekçe (kişiye gösterilir, en az beş karakter)",
    voidDone: "«{title}» denemesi geçersiz sayıldı, {points} puan geri alındı.",
    voidWhich: "Geçersiz sayılacak deneme",
    voidPickAttempt: "Kişinin denemeleri",
    voidLoading: "Denemeler yükleniyor…",
    voidNoAttempts: "Bu kişinin geçersiz sayılabilecek bir denemesi yok. Burada en az bir adımı cevaplanmış ve henüz geçersiz sayılmamış denemeler listelenir.",
    voidPrivacy: "Kişinin puanı, süresi ve cevapları burada görünmez. Yalnızca vakanın adı ve denemenin ne zaman bittiği gösterilir.",
    attemptEnded: "Bitiş: {date}", attemptStarted: "Başlangıç: {date}", attemptUnfinished: "Bitmedi",
    attemptTook: "Süre: {time}", attemptRight: "{right}/{steps} adım doğru",
    attemptFlagged: "Hızlı bitirme olarak inceleme listesinde",
    phVoids: "Geçersiz sayılan denemeler", phVoidBy: "Karar veren: {who}", pointsShort: "puan",
    restore: "Geri al", restored: "Deneme yeniden geçerli sayıldı.",
    fastLimitHead: "Olağan dışı hızlı çözüm",
    fastLimitWhat: "Tahmini sürenin bu yüzdesinden kısa sürede bitirilen ve neredeyse bütün adımları doğru cevaplanan denemeler inceleme listesine düşer. Bu yalnızca bir uyarıdır. Denemeyi geçersiz sayıp saymamaya bir yönetici karar verir. Vaka yazarlarının, editörlerin ve yöneticilerin çözümleri test çözümüdür, denetlenmez. 0 yazarsan denetim kapanır.",
    fastLimitField: "Tahmini sürenin yüzdesi", fastLimitSave: "Kaydet",
    // units
    tree: "Birim ağacı", people: "kişi", closed: "kapalı",
    staffHead: "Yöneticiler, editörler ve vaka yazarları",
    staffWhat: "Paneli kullananlar ve vaka yazanlar cevap anahtarlarını görebilir. Bu yüzden sıralamada yer almazlar ve çözümleri test çözümüdür: Puan, ikiz, işaret ya da madalya oluşturmaz, platformun hiçbir ortak rakamına katılmaz.",
    staffSuperOnly: "Rolleri yalnızca süper yönetici verip kaldırabilir.",
    staffNoSuper: "Süper yönetici tanımlı değil. Roller sunucuda komutla verilir.",
    staffPanel: "Panel rolü", staffCase: "Vaka yazımı", staffNone: "Yok",
    panelRoles: { yazem_admin: "Tam yetkili yönetici", yazem_editor: "Editör", viewer: "İzleyici" },
    caseRoles: { contributor: "Vaka yazarı", reviewer: "Gözden geçiren" },
    staffSuper: "Süper yönetici", staffSince: "{date} tarihinden beri", staffYou: "sen",
    staffChange: "Rolleri değiştir", staffRemove: "Rolleri kaldır", staffSave: "Kaydet",
    staffAddHead: "Rol ver", staffEmail: "Kişinin e-posta adresi", staffAdd: "Rol ver",
    staffAddHint: "Kişinin platforma en az bir kez giriş yapmış olması gerekir.",
    staffAddConfirm: "Rol verilen kişi sıralamadan ve platformun ortak rakamlarından çıkar. Daha önce kazandığı puanlar, ikizi, işaretleri ve madalyaları silinir, çözdüğü vakalar test çözümü olarak kalır.",
    staffRemoveConfirm: "Rolleri kaldırılan kişi sıfırdan başlar: Test çözümleri silinir, vakaları herkes gibi yeniden çözer ve sıralamaya girebilir.",
    staffYes: "Evet, devam et",
    staffJoined: "Rol verildi. Kişi artık sıralamada ve ortak rakamlarda yer almıyor.",
    staffLeft: "Roller kaldırıldı. Kişinin {n} test çözümü silindi.",
    staffChanged: "Roller güncellendi.", staffSame: "Değişiklik yok.",
    staffSuperFixed: "Süper yöneticinin tam yetkili yönetici rolü kaldırılamaz.",
    staffEmpty: "Henüz kimseye rol verilmedi.",
    domains: "Kabul edilen e-posta alan adları",
    domainWhat: "Sisteme kimin girebileceğini bu liste belirler. Giriş kodu yalnızca buradaki açık alan adlarıyla biten adreslere gönderilir.",
    registered: "kayıtlı", open: "açık", closed_: "kapalı",
    closeDomain: "Kapat", openDomain: "Aç", deleteDomain: "Sil",
    closeMeans: "Kapatılan alan adıyla biten adreslere kod gönderilmez ve bu adreslerle açılmış oturumlar hemen kapanır. Hesaplar ve geçmişleri silinmez, alan adı yeniden açılınca kişiler yeni bir kodla girebilir. Hiç kimsenin kayıtlı olmadığı bir alan adı tamamen silinebilir.",
    closeConfirm: "Bu alan adıyla kayıtlı {n} kişinin oturumu hemen kapanır ve bu adreslere kod gönderilmez. Hesaplar ve geçmişleri silinmez.",
    closeYes: "Evet, kapat", closeNo: "Vazgeç",
    domainsReadOnly: "Bu listeyi yalnızca tam yetkili yöneticiler değiştirebilir.",
    addDomain: "Alan adı ekle", domainNewHead: "Yeni alan adı",
    domainNote: "Not (isteğe bağlı): Bu alan adı kimlere ait?",
    roleWarning: "Kişinin rolü e-posta alan adına göre belirlenir ve kişi bunu değiştiremez. Öğrenci alan adını personel olarak işaretlersen öğrencilere personel yetkisi vermiş olursun. Gmail, Hotmail gibi herkesin adres açabildiği e-posta hizmetleri eklenemez.",
    addUnit: "Alt birim ekle", closeUnit: "Birimi kapat",
    unitNewHead: "{parent} altına yeni birim",
    unitNameTr: "Türkçe adı", unitNameEn: "İngilizce adı (isteğe bağlı)",
    unitNameTrHint: "Örneğin Sivil Havacılık Yüksekokulu",
    unitKind: "Türü", unitCodeCap: "Kısa kod",
    unitCodeHint: "Birimi ağaçta ayıran kısa ad. Küçük harf, rakam, - ve _ kullanılır, sonradan değişmez.",
    unitKinds: { faculty: "Fakülte", institute: "Enstitü", school: "Yüksekokul",
                 vocational_school: "Meslek yüksekokulu", directorate: "Daire başkanlığı ya da idari birim",
                 center: "Uygulama ve araştırma merkezi", department: "Bölüm" },
    unitPlace: "Kampüs haritasındaki yeri",
    unitPlaceNone: "Haritada gösterilmesin",
    unitPlaceWest: "Batı Yerleşkesi", unitPlaceEast: "Doğu Yerleşkesi",
    unitPlaceDistricts: "İlçeler",
    unitPlaceHint: "Birimin kişileri haritada seçilen binada ya da ilçede sayılır.",
    unitPlaceInherit: "Alt birimin kişileri haritada {parent} birimiyle birlikte sayılır.",
    unitFirstChild: "Bu, {parent} birimine eklenen ilk alt birim. Eklendiğinde {parent} profillerde tek başına seçilemez, kişiler alt birimlerinden birini seçer. Birimdeki {n} kişinin kaydı değişmez. Bu yüzden birimin bütün alt birimlerini art arda ekleyiniz.",
    unitSave: "Birimi ekle", unitCancel: "Vazgeç",
    unitAdded: "{name} eklendi ve profillerde seçilebilir.",
    unitWho: "Birim eklemeyi, düzenlemeyi ve kapatmayı yalnızca yazma yetkisi olan yöneticiler yapabilir.",
    unitModeCap: "Ekleme biçimi", unitModeSingle: "Tek birim", unitModeList: "Liste halinde",
    unitListCap: "Birimler, her satıra bir tane",
    unitListHint: "İngilizce adı aynı satıra | işaretiyle ya da sekmeyle ayırarak yazabilirsiniz. Excel'den iki sütun olarak da yapıştırılabilir. Bir kerede en çok 100 birim eklenir.",
    unitListPlaceholder: "Bilgisayar Mühendisliği Bölümü | Department of Computer Engineering\nMakine Mühendisliği Bölümü | Department of Mechanical Engineering",
    unitListPreview: "Eklenecek birimler ({n})",
    unitListCols: { tr: "Türkçe adı", en: "İngilizce adı", kind: "Türü", code: "Kısa kod" },
    unitListPlaceAll: "Hepsinin kampüs haritasındaki yeri",
    unitListAllOrNone: "Listedeki birimler birlikte eklenir. Bir satırda sorun varsa hiçbiri eklenmez ve sorun o satırın altında gösterilir.",
    unitListSave: "Hepsini ekle ({n})",
    unitListAdded: "{n} birim eklendi ve profillerde seçilebilir.",
    unitListTooMany: "Bir kerede en çok 100 birim eklenebilir. Listeyi bölerek ekleyiniz.",
    unitPlaceInheritList: "Alt birimlerin kişileri haritada {parent} birimiyle birlikte sayılır.",
    unitFirstChildList: "Bunlar, {parent} birimine eklenecek ilk alt birimlerdir. Eklendiklerinde {parent} profillerde tek başına seçilemez, kişiler alt birimlerinden birini seçer. Birimdeki {n} kişinin kaydı değişmez. Bu yüzden birimin bütün alt birimlerini bu listeye yazınız.",
    unitListShort: "Türkçe ad en az üç harf olmalıdır.",
    unitListTwice: "Bu ad listede iki kez geçmektedir.",
    unitListCodeTwice: "Bu kısa kod listede iki kez geçmektedir.",
    unitListCodeBad: "Kısa kod küçük bir harfle başlamalı ve 2 ile 30 karakter arasında olmalıdır.",
    unitEdit: "Düzenle", unitEditHead: "{name} birimini düzenle",
    unitCodeFixed: "Kısa kod: {code}. Birimin ağaçtaki yolu bu koddan oluştuğu için değişmez.",
    unitPlaceParent: "Üst birimle aynı yer ({place})",
    unitPlaceMoves: "Bu birimin yeri değişince aynı yerde sayılan alt birimleri de birlikte taşınır.",
    unitEditSave: "Değişiklikleri kaydet",
    unitEdited: "{name} güncellendi.",
    unitFollowed: "{n} alt birim de yeni yere taşındı.",
    unitAt: "Harita: {place}", unitAtNone: "Haritada yok", unitAtParent: "Harita: üst birimle aynı yer",
    unitExtraPeople: "+{n} ek",
    unitExtraPeopleHelp: "{n} kişi bu birimi ek birim olarak seçti. Bu kişiler hesaplamalarda kendi birincil birimlerinde sayılır.",
    closeWarn: "Bu birimde {n} kişi var. Birimi kapatmak kayıtları silmez. Birim yeni kayıtlara kapanır ve bu kişiler başka bir birime taşınana kadar birimsiz kalır.",
    depthNote: "Ağaçta seçilebilir iki düzey var. Daha alt düzeylerde kişi sayısı raporlama eşiğine zaten ulaşmıyor.",
    unitSearch: "Birim ara", unitSearchHint: "Birim ara: ad ya da kısa kod",
    unitKids: "{n} alt birim", unitKidsNone: "Alt birimi yok",
    unitOpenAll: "Hepsini aç", unitCloseAll: "Hepsini kapat",
    unitNoMatch: "Bu aramaya uyan birim yok.",
    unitTreeHow: "Bir birimin alt birimleri, yanındaki alt birim sayısına basınca altında açılır. Alt birim ekle düğmesi, formu var olan alt birimlerin hemen altında açar.",
    // reports
    participation: "Katılım", byUnit: "Birime göre", pct: "oran",
    eligible: "hedeflenen", finished: "tamamlayan",
    belowThreshold: "{n} birim, 10 kişilik eşiğin altında kaldığı için gösterilmiyor.",
    weakest: "En zayıf alanlar", weakestHint: "Haftanın vakası buradan seçilir.",
    dims: {
      prompt_design: "Görev ve Prompt Tasarımı", verification: "Doğrulama",
      integrity: "Atıf ve Dürüstlük", privacy: "Veri Mahremiyeti",
      manipulation: "Manipülasyon Direnci", op_security: "Kurumsal Güvenlik",
      boundaries: "Sınır ve Yanlılık",
    },
    twinAccHead: "İkizin isabeti",
    twinAccSteps: "Tahmin edilen adım", twinAccBrier: "Brier puanı", twinAccRel: "Kalibrasyon", twinAccRes: "Ayırt edicilik",
    twinAccUnc: "Belirsizlik",
    twinAccFew: "İkizin isabeti, en az {n} kişi cevap verdikten sonra hesaplanıyor.",
    twinAccWhat: "İkiz, her adımın sonucunu adım gösterilirken tahmin ediyor ve tahmini mühürlüyor. Tahmin, kısmi puanı da içeren beklenen sonuçtur. Burada her tahmin, aynı türden ve benzer tahminle gösterilmiş adımların kampüste ne sıklıkla tam doğru cevaplandığına bakılarak tam doğru cevap olasılığına çevrilir. Brier puanı bu olasılıkların isabetini ölçer: Sıfır kusursuz tahmin demek, 0,25 ise her adım için %50 demekle aynı.",
    twinAccShow: "Kampüs haritasında herkese göster", twinAccHide: "Herkesten gizle",
    twinAccIsPublic: "Şu an herkes görüyor.", twinAccIsPrivate: "Şu an yalnızca yöneticiler görüyor.",
    // problem reports
    reportsHead: "Vakalarla ilgili bildirimler",
    reportsWhat: "Kişilerin vakalarda gördüğü sorunlar burada vaka vaka listelenir. Bildirenin yalnızca rolü görünür, adı ve kullanıcı adı ise yalnızca bildirirken bunu seçtiyse görünür. Bir bildirimi kapatırken yazdığın not bildirene gösterilir. Adını paylaşan bir bildirene, bildirimi düzeltildi olarak kapatırken Katkı madalyası verebilirsin.",
    reporterNamed: "Bildiren: {name} · @{username}", reporterHidden: "Bildiren adını paylaşmadı",
    medalGive: "{medal} madalyası ver", medalHeld: "{medal} madalyası bu kişide zaten var",
    medalGiven: "Bildirim kapatıldı ve {medal} madalyası verildi. Kişi kutlamasını bir sonraki girişinde görecek.",
    medalAlready: "Bildirim kapatıldı. {medal} madalyası bu kişide zaten vardı.",
    reportsOpen: "Açık", reportsClosed: "Kapatılmış",
    reportsNone: "Açık bildirim yok.",
    reportsNoneClosed: "Kapatılmış bildirim yok.",
    reportKinds: { answer_key: "Cevap anahtarı yanlış", source: "Kaynak ya da künye hatalı",
                   wording: "Metin anlaşılmıyor", technical: "Teknik sorun", other: "Diğer" },
    reportStates: { open: "Açık", fixed: "Düzeltildi", dismissed: "Değişiklik gerekmedi" },
    reportWhole: "Vakanın geneli", reportStep: "{n}. adım",
    reportVariant: "{v} varyantı", reportVersion: "sürüm {n}",
    reportNote: "Bildirene gösterilecek not (isteğe bağlı)",
    markFixed: "Düzeltildi olarak kapat", markDismissed: "Değişiklik gerekmiyor",
    reopen: "Yeniden aç",
    closeAll: "Bu vakanın bütün açık bildirimlerini kapat",
    closeAllWhat: "{n} açık bildirim aynı notla kapatılacak.",
    openCount: "{n} açık",
    editCase: "Bu vakayı düzenle",
    editCaseHint: "Vakanın yeni bir sürümü açılır. Adımlar ve varyantlar aynı kalır. Metinler, cevap anahtarı ve kaynaklar değişebilir. Yeni sürüm yayımlanana kadar herkes yayındaki sürümü çözer.",
    editVersion: { tr: "Türkçesini düzenle", en: "İngilizcesini düzenle" },
    addVersion: { tr: "Türkçe sürüm ekle", en: "İngilizce sürüm ekle" },
    addVersionHint: "Vakanın bu dildeki sürümü, var olan sürümün bir kopyası olarak açılır. Adımlar, cevaplar ve sayılar aynı kalır, yalnızca metinler bu dilde yazılır. Bu sürüm incelenip yayımlanınca vaka iki dilde sunulur. Kim hangi dildekini çözerse çözsün aynı vakayı çözmüş olur.",
    reportFrom: "{l} sürümden gönderildi",
    editingBy: "Bu vakanın yeni bir sürümünü {who} hazırlıyor. Bir vakanın her dilinde aynı anda yalnızca bir sürüm açık olabilir.",
    openDraft: "Taslağı aç",
    editNeedsAuthor: "Bir vakayı düzenlemek için yönetici olmanın yanında vaka yazarı da olman gerekiyor.",
    // drafts and import
    draftsHead: "Yayımlanmayı bekleyen taslaklar",
    draftsNone: "Onaylanıp yayımlanmayı bekleyen taslak yok.",
    draftsWaiting: "{n} taslak incelemede. Her taslağı Vaka Yazımı ekranında, yazarından başka bir yazar inceler.",
    draftOrigin: { editor: "Yeni vaka", import: "Dosyadan", revision: "Yeni sürüm",
                   translation: "Yeni dil sürümü" },
    draftAddsLanguage: "Yayımlanınca vaka bu dilde de sunulur. Hangi dilde çözülürse çözülsün aynı vaka sayılır.",
    draftBy: "Yazan: {who}", draftApprovedBy: "Onaylayan: {who}", draftVersion: "sürüm {n}",
    draftReplaces: "Yayımlanınca yayındaki sürümün yerine geçer. Vakayı çözmekte olanlar kaldıkları yerden devam eder.",
    publishDraft: "Yayımla",
    draftPublished: "Yayımlandı. Hedef kitlesini yukarıdaki vaka listesinden ayarlayabilirsin.",
    importHead: "Dosyadan vaka ekleme",
    importWhat: "YAML ya da JSON dosyalarını veya bunları içeren bir zip dosyasını yükle. Her vaka, Vaka Yazımı ekranındaki denetimden geçer. Sistem, puanlamanın doğru çalıştığını görmek için her varyantı bir kez çözer. Sorunsuz olanlar doğrudan incelemeye gider, sorunlu olanlar düzeltilmek üzere taslak olarak kalır. İçe aktardığın vakayı sen onaylayamazsın: Başka bir yazar inceler, onaylanınca burada yayımlanır.",
    importLimits: "Dosya başına en çok 5 MB, bir seferde en çok 200 vaka.",
    importChoose: "Dosya seç", importSend: "İçe aktar", importNone: "Henüz dosya seçilmedi.",
    importState: { in_review: "İncelemede", draft: "Taslak, düzeltilmeli", rejected: "Kabul edilmedi" },
    importSummary: "{r} incelemede, {d} taslak, {x} kabul edilmedi",
    importRevision: "Yayındaki vakanın yeni sürümü",
    importMore: "ve {n} sorun daha",
    importNeedsAuthor: "Dosyadan vaka eklemek için yönetici olmanın yanında vaka yazarı da olman gerekiyor.",
    // limits
    visHead: "Ziyaretçiler",
    visWhat: "Kampüs sayfası giriş yapmadan da açılabilir. Açıkken ziyaretçiler haritayı, gökyüzünü ve zaman çubuğunu, kampüs ve bina düzeyindeki sayıları, kampüste geçen vakaların adlarını ve herkese açık duyuruları görür. Kişilere ait bir bilgi gösterilmez. Değişiklik ziyaretçilere hemen yansır.",
    visCampus: "Kampüs sayfası",
    visCampusWhat: "Bu ayar açıkken giriş sayfasında “Kampüsü gör” düğmesi de görünür.",
    visTwin: "Kampüs ikizi",
    visTwinWhat: "Kampüsün alanlara göre gül grafiği, ikizin günlük tahmini, güven ve isabet, zaman çubuğunda geçmiş günlerle birlikte.",
    visUnits: "Birimlerin alan karşılaştırması",
    visUnitsWhat: "Seçilen birimin en güçlü ve en zayıf alanı ile alanlarının kampüse göre durumu.",
    visBoard: "Sıralama",
    visBoardWhat: "Yalnızca profilinde dışarıdan görünmeyi ayrıca kabul edenler listelenir. Sıralamadaki {m} kişiden {n} kişi kabul etti.",
    visTurnOn: "Aç", visTurnOff: "Kapat",
    visPageOff: "Kampüs sayfası kapalıyken öteki bölümler de ziyaretçilere kapalıdır.",
    limitsHead: "Çözüm sınırları",
    limitsWhat: "Oturum, kişinin ilk vakaya başlamasıyla açılır ve belirlenen süre boyunca sürer. Süre bitince bekleme süresi başlar. Bekleme bittikten sonra kişi yeni bir kodla giriş yapınca yeni oturum açılır. Başlanmış bir vaka her zaman bitirilebilir. Yöneticiler bu sınırlara takılmaz.",
    limitsOn: "Sınırlar şu an uygulanıyor.", limitsOff: "Sınırlar şu an devre dışı, herkes istediği kadar vaka çözebilir.",
    limitsTurnOn: "Sınırları uygula", limitsTurnOff: "Sınırları devre dışı bırak",
    limitCases: "Oturum başına vaka sayısı", limitMinutes: "Oturum süresi (dakika)",
    limitCooldown: "Bekleme süresi (saat)", limitWeekly: "Haftalık vaka sınırı",
    limitRange: "{lo} ile {hi} arası", limitBad: "{field} {lo} ile {hi} arasında olmalı.",
    limitsSave: "Sınırları kaydet", limitsSaved: "Sınırlar kaydedildi",
    // sign-in codes
    codeLimitHead: "Giriş kodu sınırı",
    codeLimitWhat: "Bir IP adresinden bir saatte istenebilecek giriş kodu sayısı. Kampüs ağında çok kişi internete aynı IP adresiyle çıkar. Bir derste ya da bir tanıtım etkinliğinde çok kişi aynı anda giriş yapacaksa bu sayıyı önceden artır. Değişiklik hemen geçerli olur.",
    codeLimitField: "Saat başına kod sayısı",
    codeLimitSave: "Kaydet",
    // what became of each request for a sign-in code
    signHead: "Giriş kodu kayıtları",
    signWhat: "Son {days} günde istenen giriş kodları ve her birine ne olduğu: Ne zaman gönderildiği, ikinci kez gönderilip gönderilmediği, kullanılıp kullanılmadığı. Biri kodun gelmediğini söylediğinde adresini ya da ekranında gördüğü talep numarasını buraya yaz. Bu kayıtları yalnızca tam yetkili yöneticiler görür, kodların kendisi hiçbir yerde tutulmaz.",
    signResendNote: "Kullanılmayan kod gönderildikten {m} dakika sonra aynı haliyle bir kez daha gönderilir. Her kod istendiği andan {ttl} dakika sonra geçersiz olur ve yalnızca bir adresin en son istenen kodu geçerlidir.",
    signResendOff: "İkinci gönderim kapalı. Her kod istendiği andan {ttl} dakika sonra geçersiz olur ve yalnızca bir adresin en son istenen kodu geçerlidir.",
    signDay: "Son 24 saat",
    signDayLine: "{n} talep, {used} kullanılan kod, {resent} ikinci gönderim. İkinci gönderimden sonra kullanılan: {after}.",
    signDomain: "Alan adı", signRequests: "Talep", signCodes: "Gönderilen", signUsedCol: "Kullanılan",
    signResentCol: "İkinci gönderim", signAfterCol: "İkinciden sonra kullanılan",
    signMedianCol: "Kullanıma kadar geçen süre (ortanca)",
    signSearch: "Adres, adresin bir kısmı ya da talep numarası",
    signFilter: "Durum", signAll: "Hepsi", signFind: "Ara", signRefresh: "Yenile",
    signEmpty: "Bu ölçütlere uyan kayıt yok.",
    signNone: "Son {days} günde giriş kodu istenmedi.",
    signDemo: "Tanıtımda giriş kodu gönderilmez, bu yüzden burada kayıt görünmez.",
    signMore: "En yeni {n} kayıt gösteriliyor. Daha eskileri için aramayı ya da durumu daralt.",
    signPurpose: { login: "Giriş", reverify: "Panel kodu" },
    signAccount: "hesabı var", signNoAccount: "henüz hesabı yok",
    signStatus: {
      sending: "Gönderiliyor", waiting: "Bekliyor", used: "Kullanıldı",
      refused_on_use: "Kod doğru, giriş açılmadı", superseded: "Yeni talep geldi, geçersiz",
      blocked: "Çok fazla hatalı kod", expired: "Kullanılmadı, süresi doldu",
      failed: "Gönderilemedi", domain: "Alan adı kabul edilmiyor",
      address_limit: "Bu adres için saatlik sınır doldu",
      ip_limit: "Bu IP adresi için saatlik sınır doldu",
      daily_limit: "Günlük e-posta sınırı doldu", held_back: "Yeni adreslerin günlük payı doldu",
    },
    signSentAt: "gönderildi {t}", signResentAt: "ikinci kez gönderildi {t}",
    signUsedAt: "kullanıldı {t}", signSupersededAt: "yeni talep {t}", signWrong: "{n} hatalı kod",
    signRefused: { suspended: "hesap askıda", domain_closed: "alan adı kapatılmış" },
    signNotResent: "ikinci gönderim yapılmadı: {why}",
    signWhy: { daily_limit: "günlük e-posta sınırı doldu", held_back: "yeni adreslerin payı doldu",
               domain_closed: "alan adı kapatılmış" },
    signFailure: "posta sunucusu almadı: {why}",
    signAfter: "{m} dk {s} sn sonra",
    // the record of pages opened
    visitHead: "Ziyaret kaydı",
    visitWhat: "Platformun bir sayfası her açıldığında IP adresi, zaman, IP adresinden bulunan ülke, açılan sayfa ve tarayıcının kendini tanıttığı ad kaydedilir. Kayıtlar {days} gün tutulur, sonra kendiliğinden silinir. Hiçbir kayıt bir hesaba bağlanmaz ve bu kaydı yalnızca tam yetkili yöneticiler görür.",
    visitToday: "Bugün",
    visitTodayLine: "{today} ziyaretçi, {opens} sayfa açılışı ve {addresses} farklı IP adresi.",
    visitSince: "Sayaç {date} tarihinde başladı, o günden bu yana toplam {total} ziyaret.",
    visitCounted: "Giriş sayfasında, sisteme giriş panelinin altındaki satır bu sayıları gösterir. Bir IP adresi ile bir tarayıcı bir günde bir kez sayılır.",
    visitDays: "Son 14 gün", visitDay: "Gün", visitVisitors: "Ziyaretçi", visitOpens: "Sayfa açılışı",
    visitCountries: "Son 7 günde ülkelere göre IP adresi sayısı",
    visitNoCountry: "Ülkesi bilinmeyen",
    visitSearch: "IP adresi, IP adresinin başı, ülke kodu (TR gibi) ya da sayfa",
    visitFind: "Ara", visitRefresh: "Yenile",
    visitEmpty: "Bu aramaya uyan kayıt yok.",
    visitNone: "Henüz kayıt yok.",
    visitMore: "En yeni {n} kayıt görünür. Daha eskileri için aramayı daralt.",
    visitDemo: "Ziyaret kaydı platformun kendisine aittir ve gerçek kişilerin IP adreslerini içerir, bu yüzden tanıtımda gösterilmez.",
    visitGeo: "Ülke, sunucudaki bir veritabanından bulunur ve IP adresi bunun için başka bir yere gönderilmez. Veritabanının tarihi: {date}.",
    visitGeoNone: "Ülke veritabanı sunucuda bulunamadı, bu yüzden kayıtlarda ülke yer almaz.",
    visitCols: { at: "Zaman", ip: "IP adresi", country: "Ülke", page: "Sayfa", agent: "Tarayıcı" },
    // who solved which case
    solveHead: "Vaka çözüm kaydı",
    solveWhat: "Son {days} günde kimin hangi vakayı ne zaman bitirdiği ya da kaç adımını cevaplayıp yarıda bıraktığı. Yöneticilerin, editörlerin ve vaka yazarlarının test çözümleri ayrıca işaretlenir. Kayıtta puan, süre ve cevaplar yer almaz. Bu kaydı yalnızca tam yetkili yöneticiler görür.",
    solveRose: "Kampüs gülünün yaprakları",
    solveRoseLine: "Yedi yapraktan {open} tanesi açık. Bir alanın yaprağı, o alanda en az {n} kişi bir adımı cevapladığında açılır.",
    solveRoseAll: "Yedi yaprağın hepsi açık. Her alanda en az {n} kişi bir adımı cevapladı.",
    solvePetalOpen: "Açık, {who}",
    solvePetalShut: "{who} cevapladı, {more} daha gerekiyor",
    solvePetalCases: "Bu alanda adımı olan açık vaka: {n}",
    solvePetalWaiting: "Yayın tarihini bekleyen: {n}",
    solveDay: "Son 24 saat ve son 7 gün",
    solveDayLine: "Son 24 saatte bitirilen vaka: {day} ({dp}). Son 7 günde: {week} ({wp}). Yarıda duran: {open}.",
    solveTop: "Son 7 günde en çok bitirilen vakalar", solveTopCase: "Vaka", solveTopDone: "Bitiren",
    solveSearch: "Ad, kullanıcı adı, e-posta adresi ya da vaka",
    solveFilter: "Durum",
    solveStatus: { finished: "Bitti", in_progress: "Yarıda", voided: "Geçersiz sayıldı",
                   test: "Test çözümü" },
    solveStarted: "başladı {t}", solveFinished: "bitti {t}", solveSteps: "{n} adım cevaplandı",
    solveVoidedAt: "geçersiz sayıldı {t}", solveFlagged: "inceleme listesinde",
    solveEmpty: "Bu ölçütlere uyan kayıt yok.",
    solveNone: "Son {days} günde cevaplanan vaka yok.",
    solveMore: "En yeni {n} kayıt gösteriliyor. Daha eskileri için aramayı ya da durumu daralt.",
    solveNoName: "Adı girilmemiş",
    solveRole: { student: "Öğrenci", academic: "Akademik personel", admin_staff: "İdari personel" },
    // the twin's loop
    loopHead: "İkizin önerileri",
    loopWhat: "Kampüs ikizinden çıkan öneriler. Her öneri en az {k} kişinin verisine dayanıyor.",
    loopNone: "Şimdilik bir öneri yok.",
    loopWeakest: "Kampüsün en zayıf alanı {dim}. Orta zorlukta bir adımı doğru çözme olasılığı %{p}.",
    loopOverconfident: "{dim} alanında kampüs kendine fazla güveniyor: Güven ortalaması %{c}, tam doğru cevap oranı %{s}.",
    loopReviewWave: "{dim} alanında {n} kişinin tekrar zamanı geldi.",
    loopFewCases: "{dim} alanında yayında yalnızca {n} vaka var. Bu alana yeni vaka eklemek iyi olur.",
    focusThis: "Bu alanı bir hafta öne çıkar",
    focusNow: "Odak alanı {dim}, {until} tarihine kadar. Bu alanda henüz güçlü olmayan herkesin sıradaki vakası bu alandan gelir.",
    focusClear: "Odağı kaldır", focusSet: "Odak ayarlandı", focusCleared: "Odak kaldırıldı",
    hintHead: "İpucu deneyi",
    hintWhat: "İkizin tahminine göre zor geçecek her adımda, adımdan önce strateji ipucunun gösterilip gösterilmeyeceğine yazı tura ile karar veriliyor. Böylece aynı kişi hem ipuçlu hem ipucusuz adımlar çözüyor. Her kişi için ipuçlu adımlarda sonucun mühürlü tahminden ne kadar iyi çıktığı ipucusuz adımlardakiyle karşılaştırılıyor ve bu farklar kişiler üzerinden ortalanıyor.",
    hintArm: { hint: "İpucu gösterilen adımlar", control: "Gösterilmeyen adımlar", open: "Deney dışı" },
    hintGroup: "Koşul", hintPeople: "Kişi", hintSteps: "Adım",
    hintGain: "Beklenenden fark (yüzde puan)", hintHit: "Tam doğru",
    hintNone: "Henüz ipucu eşiğinin altına düşen bir adım yok.",
    hintDiff: "İpucunun etkisi {d} yüzde puan (%95 güven aralığı: {lo} ile {hi}).",
    hintWait: "Etki, iki koşulda da adımı olan en az {n} kişi olunca hesaplanır. Şu an {p} kişi var.",
    hintRunning: "Deney sürüyor.", hintStopped: "Deney durdu, ipucu herkese gösteriliyor.",
    hintStop: "Deneyi durdur, herkese ipucu göster", hintStart: "Deneyi yeniden başlat",
    hintEthics: "Sonuçlar yayımlanacaksa etik kurul onayı gerekir.",
    // people: profile approvals and suspensions
    pqHead: "Profil onayları",
    pqWaiting: "{n} değişiklik onay bekliyor",
    pqNote: "Kişiler, değişiklikleri onay beklerken de profillerini kullanmaya devam eder. Yalnızca görev değişikliği onaylanmadan geçerli olmaz. Burada başkalarına görünecek bilgileri onaylarsın. Bir değişikliği reddedersen kişi yazdığın gerekçeyi platformu bir sonraki açışında ekranın üstünde, ayrıca profil ekranında görür. Hiç onaylanmamış bir profil reddedildiğinde bu uyarı, kişi profilini düzeltip yeniden gönderene kadar her ekranda kalır.",
    pqEmpty: "Onay bekleyen değişiklik yok.",
    pqFirst: "İlk profil", pqChange: "Değişiklik",
    pqNow: "Şimdiki", pqNew: "Güncellenen",
    pqApprove: "Onayla", pqReject: "Reddet",
    pqReason: "Gerekçe (kişiye gösterilir)",
    pqSendReject: "Reddi onayla",
    pqOwn: "Bu senin değişikliğin. Başka bir yönetici karar vermeli.",
    pqRejectedBefore: "Daha önce {n} kez reddedildi",
    pqReadOnly: "Bu rolle değişiklikleri görebilirsin ama karar veremezsin.",
    pqRecent: "Son kararları göster", pqHideRecent: "Son kararları gizle",
    pqRecentNone: "Henüz karar verilmiş değişiklik yok.",
    pqBy: "Karar veren: {who}",
    pqFields: { given_name: "Ad", family_name: "Soyad", title: "Unvan", username: "Kullanıcı adı",
                unit: "Birim", role: "Görev", bio: "Biyografi",
                extra_units: "Görevlendirme ve ek birimler" },
    pqWarns: {
      word: "Argo ya da kaba olabilecek bir sözcük", social: "Sosyal medya adı",
      handle: "@ ile başlayan hesap adı", link_like: "Web adresini andıran ifade",
      repeated: "Uzun karakter tekrarı", caps: "Büyük harflerle yazılmış",
      title_in_name: "Ad alanında unvan", institutional: "Kurumu andıran kullanıcı adı",
      implausible_name: "Ad gerçek görünmüyor",
      duplicate_name: "Aynı birimde aynı adla başka biri var",
      unit_recent: "Birimini son dört ay içinde de değiştirmiş",
      role_change: "Görevi değişiyor",
    },
    pfHead: "Kişi listesi",
    pfCount: "{n} kişi",
    pfWhat: "Liste en yeni kayıttan başlar. Ad, kullanıcı adı ya da e-posta adresiyle arayabilirsin. Adresler veritabanında şifreli saklandığı için e-posta adresi tam yazılmalı.",
    pfPlaceholder: "Ad, kullanıcı adı ya da e-posta adresi",
    pfSearch: "Ara", pfNone: "Eşleşen kişi yok.", pfMore: "Daha fazla göster",
    pfRole: "Görev", pfTitle: "Unvan", pfState: "Durum", pfAll: "Hepsi",
    pfRoles: { student: "Öğrenci", academic: "Akademik personel", admin_staff: "İdari personel" },
    pfNoTitle: "Unvanı olmayan personel", pfTitleNone: "Unvan yok",
    pfStates: { approved: "Profili onaylı", unapproved: "Profili onaysız", incomplete: "Profili eksik",
                waiting: "Değişiklik bekliyor", suspended: "Askıda" },
    pfAdmin: "Yönetici", pfAuthor: "Vaka yazarı", pfSuspended: "Askıda", pfApproved: "Profili onaylı",
    pfUnapproved: "Profili onaysız", pfIncomplete: "Profili eksik",
    pfWaiting: "Bekleyen değişiklik", pfClosed: "Hesap kapalı",
    pfExtraStaff: "Görevlendirme", pfExtraStudent: "Diğer birim", pfExtraClosed: "kapatıldı",
    pfExtraNote: "Hesaplamalarda yalnızca birincil birim sayılır.",
    pcExtra: "Görevlendirme ve ek birimler",
    pcExtraHelp: "En çok {n} birim eklenebilir. Hesaplamalarda yalnızca birincil birim sayılır.",
    pcExtraAdd: "Ekle", pcExtraRemove: "Çıkar", pcExtraNone: "Ek birim yok.",
    pcExtraFull: "Ek birim sınırına ulaşıldı.", pcExtraSame: "Birincil birim ek birim olarak eklenmez.",
    pfHistory: "Geçmiş", pfHideHistory: "Geçmişi gizle",
    pfMail: "E-posta gönder",
    pcEdit: "Profili düzenle",
    pcWhat: "Düzenleme hemen geçerli olur ve profil onaylı sayılır. Kişi gerekçeyi platformu bir sonraki açışında ekranın üstünde, ayrıca profil ekranında görür. İşlem yönetim kaydına yazılır.",
    pcWaiting: "Bu kişinin onay bekleyen bir değişikliği var. Düzenlemeyi kaydedersen o istek kapanır.",
    pcRole: "Görev", pcTitle: "Unvan", pcNoTitle: "Unvan yok", pcStudentTitle: "Öğrencilerin unvanı olmaz.",
    pcUnit: "Birim", pcDept: "Bölüm", pcPick: "Seç",
    pcBio: "Biyografi (isteğe bağlı)", pcReason: "Gerekçe (kişiye gösterilir, en az beş karakter)",
    pcUnitKept: "Şu anki birimi: {unit}. Bu birim artık seçilebilen birimler arasında değil. Değiştirmezsen olduğu gibi kalır.",
    pcMissing: "Kaydetmek için eksik olanlar: {list}.",
    pcNeed: { change: "en az bir bilgide değişiklik", given: "ad", family: "soyad",
              username: "en az üç karakterlik kullanıcı adı", unit: "birim", dept: "bölüm",
              reason: "en az beş karakterlik gerekçe" },
    pcSave: "Düzenlemeyi kaydet", pcDone: "Profil düzenlendi.",
    fieldErrors: {
      characters: "Bu alanda yalnızca harf, boşluk, nokta, kesme işareti ve kısa çizgi kullanılabilir.",
      too_short: "Bu alan en az iki harf olmalı.",
      name_too_long: "Bu alan en çok 60 karakter olabilir.",
      profanity: "Bu alanda uygun olmayan bir ifade var.",
      email: "E-posta adresi eklenemez.",
      link: "Bağlantı ya da web adresi eklenemez.",
      phone: "Telefon numarası eklenemez.",
      too_long: "Biyografi en çok 160 karakter olabilir.",
      shape: "Kullanıcı adı 3 ile 24 karakter arasında olmalı ve harf ya da rakamla başlamalı. Harf, rakam, nokta, alt çizgi ve kısa çizgi kullanılabilir. Türkçeye özgü harfler (ç, ğ, ı, ö, ş, ü) kullanılamaz.",
      reserved: "Bu kullanıcı adı kullanılamaz.",
      domain_like: "Kullanıcı adı bir web adresine benzememeli.",
    },
    psSuspend: "Askıya al", psLift: "Askıdan çıkar",
    psDuration: "Süre", psDays: { 1: "1 gün", 7: "7 gün", 30: "30 gün" }, psOpenEnded: "Süresiz",
    psReason: "Gerekçe (kişiye gösterilir)",
    psNote: "Yönetim notu (isteğe bağlı)",
    psNoteHint: "Bu not kişiye platformda gösterilmez ama kişi kendi verilerini isterse ona verilir.",
    psConfirm: "Askıya almayı onayla",
    psWhat: "Kişinin açık oturumları hemen kapanır. Giriş kodunu doğruladığında neden ve ne zamana kadar askıya alındığını görür. Verileri silinmez, askıda kaldığı sürece kampüs sayılarına katılmaz.",
    psOnlyAdmin: "E-posta adreslerini görmek, profil düzenlemek ve askıya almak yalnızca tam yetkili yöneticilere açık.",
    psUntil: "Bitiş: {date}", psForever: "Süresiz",
    psLiftNote: "Askıdan çıkarma notu (isteğe bağlı)",
    plHead: "Askıdaki hesaplar", plNone: "Askıda hesap yok.",
    phSuspensions: "Askıya alma kayıtları", phChanges: "Profil değişiklikleri", phNone: "Kayıt yok.",
    phBy: "Askıya alan: {who}", phLiftedBy: "Askıdan çıkaran: {who}", phRanOut: "Süresi doldu",
    phCorrected: "Düzenleyen yönetici: {who}",
    changeStates: { pending: "Bekliyor", approved: "Onaylandı", rejected: "Reddedildi",
                    replaced: "Yerine yenisi geldi", withdrawn: "Geri çekildi" },
    demo: "Şu an örnek veri görüyorsun. Burada yaptığın hiçbir şey kaydedilmez.",
    loading: "Yükleniyor…",
    offline: "Sunucuya ulaşılamadı. Panelde gezinebilirsin ama veriler örnek, değişiklikler de kaydedilmiyor.",
  },
  en: {
    app: "Admin Panel",
    tabs: ["Publish", "Announcements", "Special opening", "E-mail", "Social media", "Correct answers", "Review", "People", "Problem reports", "Marks and medals", "Contests", "Units", "Access", "Reports"],
    mail: {
      newHead: "New e-mail",
      readOnly: "Only full administrators can send e-mail. You can see the ones sent in the list here.",
      subject: "Subject", body: "Text",
      bodyHint: "It goes as plain text. Lines saying why the person got it and how to turn such e-mails off are added below it. We suggest leaving links out: the platform teaches people not to trust unexpected links.",
      subjectEn: "Subject (English)", bodyEn: "Text (English)",
      enHint: "Optional. People whose interface is in English get this version. The subject and the text come together.",
      enHalf: "The English version needs both a subject and a text.",
      chars: "{n}/{max} characters",
      to: "To",
      modes: { all: "Everyone", groups: "By role and unit", people: "Chosen people" },
      roles: "Roles",
      role: { student: "Students", academic: "Academic staff", admin_staff: "Administrative staff" },
      units: "Units",
      unitsHint: "With no unit chosen it goes to everyone in the chosen roles. A unit includes the units under it.",
      unitFind: "Find a unit",
      find: "Search by name, username or e-mail address",
      findNone: "Nobody found.",
      peopleHint: "The people whose boxes you check are chosen. You can also add everyone a search and the filters find with one button. Only accounts in use are listed, since closed and suspended accounts get no e-mail.",
      unit: "Unit",
      found: "{n} people found", foundOne: "1 person found",
      pageAll: "Everyone shown",
      pickAll: "Choose all {n} found",
      pickedAll: "{n} people added to those chosen.", pickedAllOne: "1 person added to those chosen.",
      pickedNone: "Everyone found was already chosen.",
      pickCap: "An e-mail can go to at most {max} people, so the choice was kept to that number.",
      chosen: "Chosen: {n} people", chosenOne: "Chosen: 1 person",
      chosenMore: "and {n} more",
      clear: "Clear the choice",
      mailOff: "E-mails off",
      remove: "Remove",
      presetNote: "A new e-mail to {who}. You can change who gets it under “To” at the bottom of the form.",
      count: "This e-mail will reach {n} people.", countOne: "This e-mail will reach 1 person.",
      countNone: "Nobody among those chosen can be sent an e-mail.",
      optedOut: "{n} people chose not to get e-mails from the platform and are left out.",
      optedOutOne: "1 person chose not to get e-mails from the platform and is left out.",
      counting: "Counting…",
      test: "Send me a test",
      testSent: "A test e-mail was sent to your address.",
      testSentEn: "A test e-mail was sent to your address in Turkish and in English.",
      send: "Send",
      askTitle: "Send this e-mail to {n} people?", askTitleOne: "Send this e-mail to 1 person?",
      askBody: "It goes out in the background: at most {minute} messages a minute and {day} a day, leaving the rest for sign-in codes. At this pace it takes about {time}. Once started it cannot be undone, but what has not gone yet can be stopped.",
      askYes: "Yes, send",
      queued: "The e-mail is queued for {n} people.", queuedOne: "The e-mail is queued for 1 person.",
      list: "E-mails sent", none: "No e-mail sent yet.",
      by: "Sent by {who}",
      states: { sending: "Sending", done: "Done", cancelled: "Stopped" },
      progress: "{sent}/{total} sent",
      pending: "{n} waiting", failed: "{n} not sent", skipped: "{n} skipped",
      cancelled: "{n} stopped",
      skippedHelp: "Skipped are people who turned these e-mails off, closed their account or were suspended before their turn came.",
      stop: "Stop the rest",
      stopAsk: "Stop the messages that have not gone yet? Those sent cannot be taken back.",
      stopYes: "Yes, stop", stopped: "{n} messages stopped.", stoppedOne: "1 message stopped.",
      everyone: "Everyone", allUnits: "all units", people: "{n} chosen people", peopleOne: "1 chosen person",
      pace: "E-mails go out at no more than {minute} messages a minute and {day} a day. Sent in the last 24 hours: {today}. Waiting: {pending}.",
      hasEn: "In English",
      minutes: "{n} minutes", hours: "{n} hours", days: "{n} days",
      minutesOne: "1 minute", hoursOne: "1 hour", daysOne: "1 day",
      sample: "Sample data: real e-mails appear once the server is reached, and nothing is sent from here.",
      demoNote: "This is the demo of the platform. You can fill in the form and see how many people an e-mail would reach, but no e-mail is sent from here.",
    },
    cases: "Cases", unregistered: "Cases not yet published", noCases: "No registered cases",
    noCasesYet: "No cases published yet. Write one under Write, take it through "
      + "review, and it can be targeted and published here.",
    audience: "Audience", roles: { student: "Students", academic: "Academic", admin_staff: "Admin staff" },
    eyebrow: "SDÜ · AI LITERACY", domainExample: "example.sdu.edu.tr",
    caseAttempts: "{n} attempts", caseRules: "{n} rules",
    caseAttemptsOne: "{n} attempt", caseRulesOne: "{n} rule",
    caseLangs: { tr: "Turkish", en: "English" }, caseLangsTitle: "Languages of the case: {l}",
    status: { live: "live", scheduled: "scheduled", archived: "archived" },
    today: "today", daysAgo: "{n} days ago", daysAgoOne: "yesterday",
    targeting: "Targeting", everyone: "No rules: it goes to everyone in the audience",
    addRule: "Add a unit rule", include: "Include", exclude: "Exclude",
    subtree: "with sub-units", onlyThis: "this unit only",
    reach: "People reached", reachHint: "Computed before publishing",
    topUnits: "Largest groups", save: "Save targeting", publish: "Publish",
    saved: "Saved", published: "Published", notSaved: "Offline, not saved",
    socialHead: "Social media sharing",
    socialLede: "The text of the cards people share, its tags and the accounts it names are managed here. On X and Instagram the user names of SDÜ and YAZEM are written in the text and become mentions by themselves. LinkedIn and Facebook do not turn an account name written in the text into a link, so their texts carry tags (hashtags) alone. A change is used in every share made after it is saved.",
    socialAccountsHead: "X and Instagram accounts",
    socialAccount: { sdu: "SDÜ", yazem: "YAZEM" },
    socialPlatform: { linkedin: "LinkedIn", x: "X", instagram: "Instagram", facebook: "Facebook" },
    socialHelp: { x: "User name", instagram: "User name" },
    socialPlaceholder: { x: "@user_name", instagram: "@user.name" },
    socialAccountNote: "If a link to the account is pasted, the user name is taken from it. An account left empty stays out of the text.",
    socialTags: "Tags (hashtags)",
    socialTagsCommon: "On every platform",
    socialTagsTr: "Posts in Turkish", socialTagsEn: "Posts in English",
    socialPlatformTags: "On one platform only",
    socialPlatformTagsHelp: "These tags are added only to that platform's text, whatever the language of the post. On LinkedIn and Facebook, SDÜ and YAZEM can be named this way: e.g. #SuleymanDemirelUniversity #SDUAIARC",
    socialTagsHelp: "Up to 6 tags in each field, separated by spaces. The # is added when it is left out. A tag appears once in a text.",
    socialTexts: "The text of a share",
    socialTextsHelp: "A card's text opens with the sentence about what was earned; then come the line naming the centre and the platform, the accounts, the platform's address and the tags. A sentence left empty is replaced by the platform's own, shown faintly in its box. The names in braces are filled in when a card is shared.",
    socialTextKey: {
      level: "A new level", tier: "An area level", mark: "A rare mark", medal: "A medal",
      contest: "A contest badge", twin: "The digital twin", twin_best: "The twin's strongest area",
      source: "The centre and platform line", source_x: "The centre and platform line (short, for X)",
    },
    socialWord: { n: "the level's number", name: "the award's name", levelName: "the level's name",
                  area: "the area", tier: "the area's level", group: "the medal's group" },
    socialTextUses: "Can use: {list}",
    socialTextNone: "Takes no names in braces.",
    socialSave: "Save", socialSaved: "Saved. Shares made from now on use it.",
    socialUpdated: "Last changed: {d}",
    socialReadOnly: "Full administrators and editors can change this part.",
    socialPreview: "Preview",
    socialPreviewHelp: "The card and the text a person will see, shown with a sample achievement. Changes not yet saved are in the preview too.",
    socialPreviewKind: { level: "Level", tier: "Area level", mark: "Rare mark", medal: "Medal",
                         contest: "Contest badge", twin: "Digital twin" },
    socialPreviewOpen: "Open the person's share window",
    socialPreviewCard: "Sample share card",
    socialSampleName: "First Last",
    socialXCount: "{n}/280 characters on X",
    socialXOver: "This is over X's limit of 280 characters. Shorten the text, the tags or the account names.",
    socialPreviewLang: { tr: "Turkish", en: "English" },
    opHead: "Special opening",
    opLede: "For special days, or for critical matters everyone should know about, a window can be set to appear when the platform is opened. Its animation, the picture shown inside it, who sees it and how often are set here. At most three openings are shown on one visit; those asking to be confirmed come first.",
    opNew: "New special opening", opEdit: "Edit the opening",
    opTitle: "Title", opBody: "Text", opBodyHint: "Optional. Line breaks are kept.",
    opEnglish: "English version", opTitleEn: "Title (English)", opBodyEn: "Text (English)",
    opEnHint: "Optional. People whose interface is in English see this version; without it they see the Turkish one.",
    opChars: "{n}/{max} characters",
    opAnimation: "Animation",
    opAnimations: { confetti: "Confetti", fireworks: "Fireworks", petals: "Rose petals", snow: "Snow",
                    light: "Ring of light", remembrance: "Remembrance", alert: "Critical notice" },
    opAnimationHelp: {
      confetti: "Coloured paper falls. For celebrations and good news.",
      fireworks: "Fireworks burst in a night sky. For national holidays such as 29 October and big celebrations.",
      petals: "Rose petals drift down. Fitting for Isparta and for spring.",
      snow: "Snowflakes fall slowly. For the new year and winter days.",
      light: "A ring of light turns around the picture and stars twinkle. For awards and honours.",
      remembrance: "A dark, plain and solemn window with hardly any motion. For days of remembrance such as 10 November, and mourning.",
      alert: "A notice with a red frame that draws attention. For critical announcements and warnings.",
    },
    opPalette: "Colours",
    opPalettes: { festive: "Colourful", flag: "Red and white", brand: "The platform's colours", gold: "Gold" },
    opImage: "Picture",
    opImageHint: "Shown in the middle of the animation. PNG, JPEG or WebP; it is scaled down in the browser to at most 1200 pixels on its longer side before it is sent.",
    opImagePick: "Choose a picture", opImageChange: "Change the picture", opImageRemove: "Remove the picture",
    opImageWaiting: "The picture is uploaded when the opening is saved.",
    opImageGone: "The picture is removed when the opening is saved.",
    opAlt: "Description of the picture", opAltEn: "Description of the picture (English)",
    opAltHint: "Screen readers read this description in place of the picture.",
    opButton: "Button and link", opLink: "Link",
    opLinkHint: "Optional. An address starting with https://, or for a screen of the platform its address starting with #: e.g. #yarisma, #kampus",
    opButtonTr: "Button label", opButtonEn: "Button label (English)",
    opAudience: "Who sees it",
    opAudiences: { everyone: "Everyone (visitors who have not signed in too)", signed_in: "Everyone signed in",
                   groups: "By role and unit", people: "Chosen people" },
    opRoles: "Roles", opUnits: "Units",
    opUnitsHint: "With no unit chosen, everyone in the chosen roles sees it. A unit takes in the units under it. People are taken by the unit they are counted in; extra units do not count.",
    opPeopleHint: "The people whose boxes you check are chosen. Only accounts in use are listed.",
    opReach: "Shown to {n} people now.", opReachOne: "Shown to 1 person now.",
    opReachNone: "Nobody fits this choice now.",
    opReachVisitors: "Visitors who have not signed in come on top.",
    opRepeat: "How often",
    opRepeats: { once: "Once per person", daily: "Once a day", every_visit: "At each visit" },
    opConfirm: "Ask for “I have read it”",
    opConfirmHint: "The window closes only with the “I have read it” button. It is shown at each visit until the person confirms, and not after.",
    opWhen: "When", opStart: "Start", opEnd: "End",
    opWhenHint: "With no start, the opening starts at once. With no end, it is shown until it is switched off.",
    opActive: "On", opActiveHint: "An opening that is off is saved but shown to nobody.",
    opSave: "Save", opPreview: "Full-screen preview", opCancel: "Cancel",
    opSaved: "Saved.", opAdded: "Opening added.",
    opList: "Openings", opNone: "No special openings yet.",
    opStates: { live: "live", scheduled: "scheduled", ended: "ended", off: "off" },
    opSeen: "seen by {n} people", opSeenOne: "seen by 1 person", opConfirmed: "confirmed by {n}",
    opConfirmedOne: "confirmed by 1", opVisitors: "{n} views by visitors",
    opVisitorsOne: "1 view by a visitor",
    opFromTo: "{from} – {to}", opOpenEnd: "from {from}, no end",
    opEditBtn: "Edit", opShow: "Preview", opOff: "Switch off", opOn: "Switch on", opRemove: "Remove",
    opRemoveAsk: "Remove this opening and the record of who saw it?",
    opRemoveYes: "Yes, remove", opRemoved: "Opening removed.",
    opPreviewHead: "Preview", opPreviewHint: "Changes not yet saved are in the preview too.",
    opPreviewLang: { tr: "Turkish", en: "English" },
    opReadOnly: "Full administrators and editors can add and change special openings.",
    opAudienceShort: { everyone: "Everyone", signed_in: "Signed in", people: "{n} chosen people",
                       peopleOne: "1 chosen person" },
    opUnitsShort: "{n} units", opAllUnits: "all units",
    opConfirmShort: "confirmation asked",
    opSample: "Sample data: real openings appear once the server is reached, and nothing is saved from here.",
    excludeWins: "An exclude rule overrides an include rule.",
    importAll: "Import them all",
    importConfirm: "{n} cases will go live now, each for the groups its card shows, "
      + "with no closing date. Targeting can be changed case by case afterwards.",
    importConfirmOne: "{n} case will go live now, for the groups its card shows, "
      + "with no closing date. Targeting can be changed afterwards.",
    importYes: "Yes, import", cancel: "Cancel",
    imported: "{n} cases are live.", importFailed: "{n} cases could not be imported:",
    importedOne: "{n} case is live.", importFailedOne: "{n} case could not be imported:",
    languagesAdded: "The language versions of {n} cases were updated.",
    languagesAddedOne: "The language versions of {n} case were updated.",
    // choosing which case files to publish, and when
    unregisteredWhat: "Tick the cases to publish on their cards or paste a list of keys. Each card "
      + "shows the groups its case will open to, and its group buttons change them case by case.",
    unregisteredWhatPlain: "Tick the cases to publish or paste their keys. "
      + "Each goes to the audience its file names.",
    pasteHead: "Choosing by a list of keys",
    kindLabel: "Type", kindAll: "All types", areaLabel: "Area", areaAll: "All areas",
    groupLabel: "Audience", groupAll: "All groups", onlyChosen: "Only the chosen ones",
    groupsOfCase: "{title}: the groups it opens to", groupsOne: "A case opens to one group at least.",
    groupsUndo: "Undo", groupsUndoTitle: "The case opens to the groups its file names.",
    groupsHead: "Audience of the chosen cases",
    groupsWhat: "Mark the groups and press “Apply to the chosen ones”: every chosen case then "
      + "opens to them.",
    groupsApply: "Apply to the chosen ones", groupsFiles: "Back to the groups in the files",
    groupsApplied: "{n} cases now open to these groups.",
    groupsAppliedOne: "{n} case now opens to these groups.",
    groupsBack: "The chosen cases open to the groups in their files again.",
    groupsSum: "Cases by group:",
    unitsHead: "Units of the chosen cases",
    unitsNone: "With no unit added, the chosen cases open to everyone in their groups. Unit "
      + "rules apply to every chosen case that is published.",
    unitsSome: "These rules apply to every chosen case that is published. A case's rules can be "
      + "changed in the list of cases afterwards.",
    unitsSum: "Unit rules:",
    unitsNotAll: "Unit rules apply only when the chosen cases are published.",
    unitPeople: "{n} people", unitPeopleOne: "{n} person", ruleDrop: "Remove the rule",
    reauthHead: "Confirm it is you",
    reauthWhat: "For security, the admin panel asks for a new code 12 hours after the last sign-in "
      + "with a code. The code goes to your university e-mail address. The rest of the platform "
      + "stays open meanwhile.",
    reauthSend: "Send a code", reauthSent: "The code was sent to your university e-mail address. It is valid for 15 minutes.",
    reauthSentId: "The code for request {id} was sent to your university e-mail address. It is valid for 15 minutes, and only the latest code works.",
    reauthCode: "The six-digit code in the e-mail", reauthVerify: "Verify", reauthAgain: "Send a new code",
    stateLabel: "Status", stateAll: "Any status",
    stateNames: { live: "Live", scheduled: "Scheduled", archived: "Archived" },
    listNone: "No case matches.",
    pasteLabel: "Paste keys", pastePlaceholder: "Case keys, one per line or separated by spaces",
    pasteApply: "Choose the pasted ones", pasteDone: "{n} cases chosen.", pasteDoneOne: "{n} case chosen.",
    pasteUnknown: "Not among the unpublished cases: {keys}",
    findLabel: "Find", findPlaceholder: "Title or key",
    chooseShown: "Choose the ones shown", clearChosen: "Clear the choice",
    chosenCount: "{n} cases chosen", chosenCountOne: "{n} case chosen",
    opensLabel: "Opens", closesLabel: "Closes",
    opensHint: "Left empty, the cases open at once.",
    closesHint: "Left empty, the cases stay open. When a case closes, its correct answers are shown to those who finished it.",
    publishChosen: "Publish the chosen ones",
    chosenConfirm: "{n} cases will be published. Opens: {opens}. Closes: {closes}.",
    chosenConfirmOne: "{n} case will be published. Opens: {opens}. Closes: {closes}.",
    opensNow: "at once", closesNever: "never",
    chosenDone: "{n} cases published.", chosenDoneOne: "{n} case published.", chosenOpens: "Opens: {opens}.",
    alreadyOut: "Already published: {keys}", notOnDisk: "No file found for: {keys}",
    closeBeforeOpen: "The closing time must come after the opening.",
    closePast: "The closing time cannot be in the past.",
    typeNames: { core: "Core", weekly: "Weekly", open: "Open" }, everyoneShort: "Everyone",
    minutesShort: "min",
    shownNone: "No case matches the search and the filters.",
    // when a published case opens and closes
    datesHead: "Opening and closing",
    datesWhat: "Left without a closing time, the case stays open. When it closes it moves to the "
      + "archive and its correct answers are shown to those who finished it.",
    saveDates: "Save the dates", datesSaved: "The dates are saved.",
    publishNow: "Publish now",
    picHead: "Representative picture", picNone: "This case has no picture.",
    picUpload: "Upload a picture", picReplace: "Replace the picture", picRemove: "Remove the uploaded picture",
    picBank: "The bank's picture", picUploaded: "Uploaded in the panel",
    picBankBack: "Removing it brings the bank's picture back.",
    picHint: "PNG, JPEG or WebP, up to 5 MB. The picture is cropped to 3:2, scaled down to at most 1200 × 800 pixels, and stripped of details such as location.",
    picWorking: "Preparing the picture…", picDone: "Picture uploaded.", picRemoved: "Uploaded picture removed.",
    picType: "Choose a PNG, JPEG or WebP picture.",
    picTooBig: "The picture can be at most 5 MB.", picTooSmall: "The picture must be at least 300 × 200 pixels.",
    picUnreadable: "This picture could not be opened. Try another file.",
    bulkHead: "Upload pictures in bulk",
    bulkWhat: "Each picture whose file name is a case's key goes to that case, for example gvn-03-gece-gelen-onay-istekleri.png. A picture already there is replaced.",
    bulkChoose: "Choose pictures", bulkProgress: "{done}/{n} pictures uploaded",
    bulkDone: "{n} pictures uploaded.", bulkDoneOne: "{n} picture uploaded.", bulkUnmatched: "Files that match no case",
    bulkFailed: "Pictures that could not be uploaded",
    newsNew: "New announcement", newsEdit: "Edit the announcement",
    newsTitle: "Title", newsBody: "Text",
    newsBodyHint: "Shown as plain text; line breaks are kept.",
    newsTitleEn: "English title (optional)", newsBodyEn: "English text (optional)",
    newsEnHint: "The English interface shows this title and text, and the two go together. Left empty, the English interface shows the Turkish ones.",
    newsEnHalf: "The English title and text go together: write both or neither.",
    newsPreviewEn: "English preview", newsHasEn: "In English",
    newsLink: "Link (optional)", newsLinkHint: "Only an address that starts with https://.",
    newsAudience: "Who sees it?",
    newsAudiences: { public: "Everyone (also on the sign-in page)",
                     members: "Everyone signed in", student: "Students only",
                     staff: "Staff only (academic and administrative)" },
    newsAudienceShort: { public: "Everyone", members: "Signed in", student: "Students",
                         staff: "Staff" },
    newsStart: "Starts", newsStartHint: "Leave empty to publish now.",
    newsEnd: "Ends", newsEndHint: "Leave empty to keep it up until you remove it.",
    newsPlace: "Where the event is (optional)", newsPlaceNone: "Not on the map",
    newsPlaceHint: "When chosen, the event appears at this place on the campus map while the announcement is up.",
    newsEvent: "When the event starts",
    newsEventHint: "It leaves the map three hours after it starts.",
    newsPublish: "Publish", newsSave: "Save the change", newsCancel: "Cancel",
    newsPreview: "Preview", newsList: "Announcements", newsNone: "No announcements yet.",
    newsStates: { live: "Live", scheduled: "Scheduled", ended: "Ended" },
    newsEditBtn: "Edit", newsDelete: "Delete",
    newsDeleteAsk: "Delete this announcement? Nobody will see it again; only the administrative log keeps it.",
    newsDeleteYes: "Yes, delete",
    newsAdded: "Announcement published.", newsUpdated: "Change saved.", newsDeleted: "Announcement deleted.",
    newsReadOnly: "Full administrators and editors publish announcements.",
    newsFromTo: "{from} – {to}", newsOpenEnd: "From {from} until removed",
    newsChars: "{n}/{max}",
    // marks and medals
    awIntro: "Besides the level and the area levels, the badge carries rare marks and medals. The six rare marks that come with the platform are earned by their own conditions. Here you can add rare marks of your own and Super, Mega and Ultra medals. Choose a condition and the platform gives it to everyone who meets it. Choose to give it by hand and the administrators decide who gets it.",
    awNew: "New mark or medal", awEdit: "Edit",
    awGroup: "Group",
    awGroups: { marks: "Rare mark", super: "Super Medal", mega: "Mega Medal", ultra: "Ultra Medal" },
    awGroupsMany: { marks: "Rare marks", super: "Super Medals", mega: "Mega Medals",
                    ultra: "Ultra Medals" },
    awName: "Name", awNameEn: "English name (optional)",
    awWhat: "How it is earned", awWhatEn: "English description (optional)",
    awWhatHint: "People read this on their badge. Say the condition plainly.",
    awSuggest: "Write the description from the condition", awRuleLabel: "Condition",
    awRule: "How is it earned?",
    awKinds: { manual: "Given by the administrators", cases: "Finish a number of cases",
               case: "Finish a particular case", area: "Reach an area level",
               level: "Reach a level", streak: "Finish cases in weeks in a row",
               calibration: "Keep self-knowledge on target", points: "Reach a total of points" },
    awCount: "Number of cases", awCase: "Case", awPerfect: "Every step answered right",
    awArea: "Area", awAnyArea: "Any area", awTier: "Area level", awAreas: "In how many areas",
    awLevel: "Level", awWeeks: "Weeks in a row", awBrier: "Self-knowledge at most",
    awAnswers: "Over at least this many answers", awPoints: "Points",
    awTiers: ["Basic", "Solid", "Expert"],
    awLevels: { 2: "Practiced", 3: "Reviewer", 4: "Capable", 5: "Guide" },
    awDims: { prompt_design: "Task and Prompt Design", verification: "Verification and Hallucination Detection",
              integrity: "Citation and Academic Integrity", privacy: "Data Privacy",
              manipulation: "Manipulation Resistance", op_security: "Institutional Information Security",
              boundaries: "Limits and Bias Awareness" },
    awActive: "Can be earned", awActiveHint: "While it is off nobody can earn it. Those who hold it keep it.",
    awAdd: "Add", awSave: "Save the change", awCancel: "Cancel",
    awAdded: "Added.", awUpdated: "Change saved.", awDeleted: "Removed.",
    awChecking: "Those who already meet the condition will get it within a few minutes.",
    awPic: "Picture", awPicHint: "PNG, JPEG or WebP, at most 5 MB. The picture is cropped square, made at most 512 × 512 pixels, and anything written alongside it, such as a location, is removed. Without a picture the group's own is used.",
    awPicChoose: "Choose a picture", awPicChange: "Choose another", awPicDrop: "Remove the chosen picture",
    awPicWith: "The picture you choose is uploaded when the mark or medal is added.",
    awPicFailed: "Added, but the picture could not be uploaded: {e} You can upload it again below.",
    awGroupEmpty: "No medals in this group yet.", awAddIn: "Add {group}",
    awPicTooSmall: "A picture must be at least 96 × 96 pixels.",
    awPicUpload: "Upload a picture", awPicReplace: "Change the picture", awPicRemove: "Remove the picture",
    awPicDone: "Picture uploaded.", awPicRemoved: "Picture removed.",
    awList: "Marks and medals on the platform",
    awBuiltIn: "Comes with the platform", awOn: "On", awOff: "Off",
    awHolders: "held by {n}", awByHand: "{n} given by hand",
    awHoldersBtn: "Holders", awEditBtn: "Edit", awDeleteBtn: "Remove",
    awDeleteAsk: "Remove this? Nobody holds it yet, so it leaves the platform. Only the administrative log keeps it.",
    awDeleteYes: "Yes, remove", awCantDelete: "Somebody holds it, so it cannot be removed. You can switch it off.",
    awReadOnly: "Full administrators and editors add marks and medals.",
    awNoHolders: "Nobody holds it yet.", awWithCase: "with {c}", awGiven: "given by hand",
    awMore: "Showing the latest {n}.",
    awGrantHead: "Give by hand", awGrantFind: "Search by username or name",
    awGrantBtn: "Give", awGranted: "Given.", awRevoke: "Take back", awRevoked: "Taken back.",
    awGrantOnlyFull: "Full administrators give and take back by hand.",
    awBuiltInNote: "The marks that come with the platform are earned only by meeting their conditions.",
    awR: { manual: "Given by the administrators.", cases: "Finish {n} cases.",
           case: "Finish {c}.", casePerfect: "Answer every step of {c} right.",
           areaAny: "Reach at least {tier} in {k} areas.",
           areaOne: "Reach {tier} in {area}.",
           level: "Reach {name} (level {n}).",
           streak: "Finish at least one case a week, {n} weeks in a row.",
           calibration: "Keep self-knowledge at {b} or below over at least {n} answers.",
           points: "Reach {n} points in all." },
    ruleHead: "When are the correct answers revealed?",
    ruleWhat: "A case's correct answers are revealed to everyone who has finished it once both "
      + "conditions hold. A case past its closing date has its answers revealed by itself. Revealed "
      + "answers are never hidden again. To keep a case's answers hidden, hold them below.",
    minAnswers: "At least this many people have finished",
    minShare: "And at least this share of the people the case reaches (%)",
    saveRule: "Save the rule", ruleSaved: "Rule saved",
    revealCases: "Cases",
    revealState: { saturation: "revealed, threshold reached", closed: "revealed, case closed",
                   manual: "revealed by hand", held: "kept hidden", none: "not revealed" },
    finishedOf: "{f} / {r} people finished",
    openNow: "Reveal now", holdClosed: "Keep hidden", backToRule: "Back to the rule",
    queue: "Review queue", empty: "Queue is empty",
    queueNote: "These people are already in the system. Review is a correction queue, not a gate.",
    reasons: {
      unknown_domain: "Unknown domain", name_implausible: "Name looks off",
      unit_change: "Unit change", duplicate_suspect: "Possible duplicate",
      reported: "Reported", fast_finish: "Unusually fast finish",
    },
    fastLine: "Finished in {time} against an estimated {minutes} min · {right}/{steps} steps right",
    fastFine: "Nothing wrong",
    voidAction: "Set the attempt aside", voidConfirm: "Set aside",
    voidWhat: "The attempt's points and its effect on the twin are taken back, and the person cannot solve the case again. The reason you write is shown to the person on the case. The decision can be undone from the person's history if needed.",
    voidReason: "Reason (shown to the person, at least five characters)",
    voidDone: "The attempt at “{title}” was set aside and {points} points were taken back.",
    voidWhich: "The attempt to set aside",
    voidPickAttempt: "The person's attempts",
    voidLoading: "Loading the attempts…",
    voidNoAttempts: "This person has no attempt that can be set aside. Listed here are attempts with at least one step answered that are not set aside already.",
    voidPrivacy: "The person's points, times and answers are not shown here, only the case and when the attempt ended.",
    attemptEnded: "Finished: {date}", attemptStarted: "Started: {date}", attemptUnfinished: "Not finished",
    attemptTook: "Time: {time}", attemptRight: "{right}/{steps} steps right",
    attemptFlagged: "On the review list as a quick finish",
    phVoids: "Attempts set aside", phVoidBy: "Decided by {who}", pointsShort: "points",
    restore: "Undo", restored: "The attempt counts again.",
    fastLimitHead: "Unusually fast finishes",
    fastLimitWhat: "A case finished in less than this share of its estimated time, with nearly all of its steps right, goes on the review list. This is only a flag; an administrator decides whether to set the attempt aside. Case authors', editors' and administrators' solves are test runs and are not checked. 0 turns the check off.",
    fastLimitField: "Share of the estimated time (%)", fastLimitSave: "Save",
    resolve: "Resolve", dismiss: "Dismiss", moveTo: "Move to unit", inQueue: "in queue",
    tree: "Unit tree", people: "people", closed: "closed",
    staffHead: "Administrators, editors and case authors",
    staffWhat: "Those who use the panel or write cases can read the answer keys. So they are not on the ranking and their solves are test runs: they build no points, twin, marks or medals and count toward none of the platform's shared figures.",
    staffSuperOnly: "Only the super administrator can give and take roles.",
    staffNoSuper: "No super administrator is set. Roles are given with a command on the server.",
    staffPanel: "Panel role", staffCase: "Case writing", staffNone: "None",
    panelRoles: { yazem_admin: "Full administrator", yazem_editor: "Editor", viewer: "Viewer" },
    caseRoles: { contributor: "Case author", reviewer: "Reviewer" },
    staffSuper: "Super administrator", staffSince: "since {date}", staffYou: "you",
    staffChange: "Change roles", staffRemove: "Remove roles", staffSave: "Save",
    staffAddHead: "Give a role", staffEmail: "The person's email address", staffAdd: "Give the role",
    staffAddHint: "The person must have signed in to the platform at least once.",
    staffAddConfirm: "A person given a role leaves the ranking and the platform's shared figures. The points, twin, marks and medals they had are deleted, and the cases they solved stay as test runs.",
    staffRemoveConfirm: "A person whose roles are removed starts afresh: their test runs are deleted, and they solve cases again like anyone else and can appear on the ranking.",
    staffYes: "Yes, go ahead",
    staffJoined: "The role was given. The person is no longer on the ranking or in the shared figures.",
    staffLeft: "The roles were removed. {n} test runs of theirs were deleted.",
    staffLeftOne: "The roles were removed. {n} test run of theirs was deleted.",
    staffChanged: "The roles were updated.", staffSame: "Nothing changed.",
    staffSuperFixed: "The super administrator's full administrator role cannot be taken away.",
    staffEmpty: "Nobody has a role yet.",
    domains: "Accepted email domains",
    domainWhat: "This list decides who can get in. Sign-in codes go only to addresses ending in one of the open domains.",
    registered: "registered", open: "open", closed_: "closed",
    closeDomain: "Close", openDomain: "Open", deleteDomain: "Delete",
    closeMeans: "A closed domain gets no codes, and the sessions opened with its addresses end at once. Accounts and their history are kept; when the domain opens again people sign in with a new code. A domain nobody has used can be deleted outright.",
    closeConfirm: "The sessions of the {n} people registered with this domain end at once, and no codes go to these addresses. Accounts and their history are kept.",
    closeConfirmOne: "The sessions of the {n} person registered with this domain end at once, and no codes go to this address. The account and its history are kept.",
    closeYes: "Yes, close it", closeNo: "Cancel",
    domainsReadOnly: "Only full administrators can change this list.",
    addDomain: "Add a domain", domainNewHead: "A new domain",
    domainNote: "Note (optional): whose addresses are these?",
    roleWarning: "The role comes from the domain and cannot be changed by the person. Marking a student domain as staff gives students staff access. Mail services where anyone can open an address, such as Gmail or Hotmail, cannot be added.",
    addUnit: "Add sub-unit", closeUnit: "Close unit",
    unitNewHead: "A new unit under {parent}",
    unitNameTr: "Turkish name", unitNameEn: "English name (optional)",
    unitNameTrHint: "For example Sivil Havacılık Yüksekokulu",
    unitKind: "Kind", unitCodeCap: "Short code",
    unitCodeHint: "A short name that sets the unit apart in the tree. Small letters, digits, - and _; it cannot be changed later.",
    unitKinds: { faculty: "Faculty", institute: "Institute", school: "School",
                 vocational_school: "Vocational school", directorate: "Directorate or office",
                 center: "Application and research center", department: "Department" },
    unitPlace: "Place on the campus map",
    unitPlaceNone: "Not on the map",
    unitPlaceWest: "West Campus", unitPlaceEast: "East Campus",
    unitPlaceDistricts: "Districts",
    unitPlaceHint: "The unit's people are counted in the chosen building or district on the map.",
    unitPlaceInherit: "The sub-unit's people are counted with {parent} on the map.",
    unitFirstChild: "This is the first sub-unit of {parent}. Once it is added, {parent} cannot be chosen on its own in a profile; people choose one of its sub-units. The {n} people in the unit keep their records. Add all of its sub-units one after another.",
    unitSave: "Add the unit", unitCancel: "Cancel",
    unitAdded: "{name} was added and can be chosen in profiles.",
    unitWho: "Only administrators who can make changes add, edit or close units.",
    unitModeCap: "How to add", unitModeSingle: "One unit", unitModeList: "As a list",
    unitListCap: "Units, one per line",
    unitListHint: "Put the English name on the same line after a | or a tab; two columns pasted from Excel work too. Up to 100 units are added at once.",
    unitListPlaceholder: "Bilgisayar Mühendisliği Bölümü | Department of Computer Engineering\nMakine Mühendisliği Bölümü | Department of Mechanical Engineering",
    unitListPreview: "Units to add ({n})",
    unitListCols: { tr: "Turkish name", en: "English name", kind: "Kind", code: "Short code" },
    unitListPlaceAll: "Place on the campus map for all of them",
    unitListAllOrNone: "The units in the list are added together. If a line has a problem, none is added and the problem is shown under that line.",
    unitListSave: "Add all ({n})",
    unitListAdded: "{n} units were added and can be chosen in profiles.",
    unitListAddedOne: "{n} unit was added and can be chosen in profiles.",
    unitListTooMany: "At most 100 units can be added at once. Split the list.",
    unitPlaceInheritList: "The sub-units' people are counted with {parent} on the map.",
    unitFirstChildList: "These are the first sub-units of {parent}. Once they are added, {parent} cannot be chosen on its own in a profile; people choose one of its sub-units. The {n} people in the unit keep their records. Put all of its sub-units in this list.",
    unitListShort: "The Turkish name needs at least three letters.",
    unitListTwice: "This name is in the list twice.",
    unitListCodeTwice: "This short code is in the list twice.",
    unitListCodeBad: "The short code must begin with a small letter and be 2 to 30 characters long.",
    unitEdit: "Edit", unitEditHead: "Edit {name}",
    unitCodeFixed: "Short code: {code}. It does not change, since the unit's path in the tree is made from it.",
    unitPlaceParent: "Same place as the unit above ({place})",
    unitPlaceMoves: "When this unit moves, its sub-units counted in the same place move with it.",
    unitEditSave: "Save the changes",
    unitEdited: "{name} was updated.",
    unitFollowed: "{n} sub-units moved with it.",
    unitFollowedOne: "{n} sub-unit moved with it.",
    unitAt: "Map: {place}", unitAtNone: "Not on the map", unitAtParent: "Map: with the unit above",
    unitExtraPeople: "+{n} extra",
    unitExtraPeopleHelp: "{n} people named this unit as an extra unit. They are counted in their own main units.",
    unitExtraPeopleHelpOne: "{n} person named this unit as an extra unit. They are counted in their own main unit.",
    closeWarnOne: "{n} person is in this unit. Closing does not delete anything; the unit stops accepting registrations and this person has no unit until they are moved.",
    closeWarn: "{n} people are in this unit. Closing does not delete anything; the unit stops accepting registrations and these people have no unit until they are moved.",
    depthNote: "The tree is two selectable levels deep. Anything deeper never clears the reporting threshold.",
    unitSearch: "Find a unit", unitSearchHint: "Find a unit: name or short code",
    unitKids: "{n} sub-units", unitKidsOne: "1 sub-unit", unitKidsNone: "No sub-units",
    unitOpenAll: "Open all", unitCloseAll: "Close all",
    unitNoMatch: "No unit matches this search.",
    unitTreeHow: "A unit's sub-units open beneath it when you press the count beside it. Add sub-unit opens its form just below the sub-units already there.",
    participation: "Participation", byUnit: "By unit", pct: "rate",
    eligible: "targeted", finished: "finished",
    belowThreshold: "{n} units are held back by the threshold (n < 10).",
    belowThresholdOne: "{n} unit is held back by the threshold (n < 10).",
    weakest: "Weakest areas", weakestHint: "This is what next week's case is chosen from.",
    dims: {
      prompt_design: "Task and Prompt Design", verification: "Verification",
      integrity: "Citation and Integrity", privacy: "Data Privacy",
      manipulation: "Manipulation Resistance", op_security: "Institutional Security",
      boundaries: "Limits and Bias",
    },
    twinAccHead: "Twin accuracy",
    twinAccSteps: "Steps predicted", twinAccBrier: "Brier score", twinAccRel: "Calibration", twinAccRes: "Discrimination",
    twinAccUnc: "Uncertainty",
    twinAccFew: "Twin accuracy is computed once at least {n} people have answered.",
    twinAccWhat: "The twin predicts each step's outcome when the step is shown and seals the prediction. The prediction is the expected outcome, partial credit included. Here each one is turned into a chance of being fully right from how often steps of the same kind, shown with a similar prediction, were fully right on campus. The Brier score measures how accurate those chances are: zero is a perfect forecast, and 0.25 is the same as saying 50% for every step.",
    twinAccShow: "Show everyone on the campus map", twinAccHide: "Hide from everyone",
    twinAccIsPublic: "Everyone can see it now.", twinAccIsPrivate: "Only administrators can see it now.",
    // problem reports
    reportsHead: "Problem reports about cases",
    reportsWhat: "Problems people found in cases, grouped by case. Only the writer's role is shown; their name and username are shown only if they chose so when reporting. The note you write when closing a report is shown to its writer. A writer who shared their name can be given the Contribution medal when you close their report as fixed.",
    reporterNamed: "Reported by {name} · @{username}", reporterHidden: "The writer did not share their name",
    medalGive: "Give the {medal} medal", medalHeld: "This person already holds the {medal} medal",
    medalGiven: "The report was closed and the {medal} medal given. The person will see it celebrated at their next visit.",
    medalAlready: "The report was closed. This person already held the {medal} medal.",
    reportsOpen: "Open", reportsClosed: "Closed",
    reportsNone: "No open reports.",
    reportsNoneClosed: "No closed reports.",
    reportKinds: { answer_key: "The answer key is wrong", source: "A source or reference is wrong",
                   wording: "The text is unclear", technical: "A technical problem", other: "Other" },
    reportStates: { open: "Open", fixed: "Fixed", dismissed: "No change needed" },
    reportWhole: "The case as a whole", reportStep: "Step {n}",
    reportVariant: "Variant {v}", reportVersion: "version {n}",
    reportNote: "Note for the writer (optional)",
    markFixed: "Close as fixed", markDismissed: "No change needed",
    reopen: "Reopen",
    closeAll: "Close all open reports of this case",
    closeAllWhat: "{n} open reports will be closed with the same note.",
    closeAllWhatOne: "{n} open report will be closed with this note.",
    openCount: "{n} open",
    editCase: "Edit this case",
    editCaseHint: "A new version of the case is opened. Steps and variants stay as they are; wording, the answer key and sources can change. Until the new version is published, everyone solves this one.",
    editVersion: { tr: "Edit the Turkish version", en: "Edit the English version" },
    addVersion: { tr: "Add a Turkish version", en: "Add an English version" },
    addVersionHint: "The version in this language opens as a copy of the existing one. Steps, answers and numbers stay as they are; only the texts are written in this language. Once it is reviewed and published, the case is offered in both languages. Whichever one a person solves, they have solved the same case.",
    reportFrom: "Sent from the {l} version",
    editingBy: "{who} is preparing a new version of this case. Each language of a case can have only one version open at a time.",
    openDraft: "Open the draft",
    editNeedsAuthor: "To edit a case you need to be a case author as well as an administrator.",
    draftsHead: "Drafts waiting to be published",
    draftsNone: "No approved drafts are waiting.",
    draftsWaitingOne: "{n} draft is in review. An author who did not write it reviews it in the Write screen.",
    draftsWaiting: "{n} drafts are in review. An author who did not write them reviews them in the Write screen.",
    draftOrigin: { editor: "New case", import: "From a file", revision: "New version",
                   translation: "New language version" },
    draftAddsLanguage: "Once published, the case is also offered in this language. Whichever language it is solved in, it counts as the same case.",
    draftBy: "By {who}", draftApprovedBy: "Approved by {who}", draftVersion: "version {n}",
    draftReplaces: "Once published it replaces the live version. People in the middle of the case carry on where they were.",
    publishDraft: "Publish",
    draftPublished: "Published. Its audience can be set in the case list above.",
    importHead: "Add cases from files",
    importWhat: "Upload YAML or JSON files, or a zip of them. Each case goes through the editor's checks and every variant is solved once. Sound cases go straight to review; the others stay as drafts to be corrected. You cannot approve a case you imported: another author reviews it, and once approved it is published here.",
    importLimits: "At most 5 MB per file and 200 cases at a time.",
    importChoose: "Choose files", importSend: "Import", importNone: "No files chosen yet.",
    importState: { in_review: "In review", draft: "Draft, needs fixing", rejected: "Rejected" },
    importSummary: "{r} in review, {d} drafts, {x} rejected",
    importRevision: "A new version of a live case",
    importMore: "and {n} more problems", importMoreOne: "and {n} more problem",
    importNeedsAuthor: "To add cases from files you need to be a case author as well as an administrator.",
    visHead: "Visitors who have not signed in",
    visWhat: "The campus page can be opened without signing in. While it is open, visitors see the map, the sky and the time bar, the figures for the campus and its buildings, the titles of the cases set on campus and the announcements meant for everyone. Nothing about any one person is shown. A change reaches visitors at once.",
    visCampus: "The campus page",
    visCampusWhat: "The See the campus link on the sign-in page comes and goes with it.",
    visTwin: "The campus twin",
    visTwinWhat: "The campus rose by area, the twin's daily forecast, confidence and accuracy.",
    visUnits: "Units by area",
    visUnitsWhat: "When a unit is selected, its strongest and weakest areas and how its areas stand against the campus.",
    visBoard: "The ranking",
    visBoardWhat: "Only people who also agreed in their profile to be seen from outside are listed. {n} of the {m} people on the ranking have agreed.",
    visTurnOn: "Open", visTurnOff: "Close",
    visPageOff: "While the campus page is closed, the other parts are closed to visitors too.",
    limitsHead: "Solving limits",
    limitsWhat: "A session opens when a person starts their first case and lasts the set time. When it ends a waiting period starts. The next session opens after the wait, with a new sign-in code. A started case can always be finished. Administrators are not limited.",
    limitsOn: "The limits are on.", limitsOff: "The limits are off; anyone can solve as many cases as they like.",
    limitsTurnOn: "Turn the limits on", limitsTurnOff: "Turn the limits off",
    limitCases: "Cases per session", limitMinutes: "Session length (minutes)",
    limitCooldown: "Waiting period (hours)", limitWeekly: "Weekly case limit",
    limitRange: "{lo} to {hi}", limitBad: "{field} must be between {lo} and {hi}.",
    limitsSave: "Save the limits", limitsSaved: "Limits saved",
    codeLimitHead: "Sign-in code limit",
    codeLimitWhat: "How many sign-in codes one IP address may ask for in an hour. On the campus network many people reach the internet through the same address, so raise it beforehand when many people will sign in at once, in a class or at an event. A change applies at once.",
    codeLimitField: "Codes per hour",
    codeLimitSave: "Save",
    // what became of each request for a sign-in code
    signHead: "Sign-in code records",
    signWhat: "The sign-in codes asked for over the last {days} days and what became of each: when it went out, whether it was sent a second time, whether it was used. When someone says their code did not arrive, type their address or the request number they saw on screen here. Only full administrators see these records, and the codes themselves are never kept.",
    signResendNote: "An unused code goes out once more, unchanged, {m} minutes after it was sent. Every code expires {ttl} minutes after it was asked for, and only the latest code of an address works.",
    signResendOff: "Second sendings are off. Every code expires {ttl} minutes after it was asked for, and only the latest code of an address works.",
    signDay: "Last 24 hours",
    signDayLine: "{n} requests, {used} codes used, {resent} second sendings. Used after the second sending: {after}.",
    signDomain: "Domain", signRequests: "Requests", signCodes: "Sent", signUsedCol: "Used",
    signResentCol: "Sent again", signAfterCol: "Used after the second",
    signMedianCol: "Time until used (median)",
    signSearch: "Address, part of an address or request number",
    signFilter: "Status", signAll: "All", signFind: "Search", signRefresh: "Refresh",
    signEmpty: "No records match.",
    signNone: "No sign-in codes were asked for in the last {days} days.",
    signDemo: "The demo sends no sign-in codes, so no records appear here.",
    signMore: "The newest {n} records are shown. Narrow the search or the status for older ones.",
    signPurpose: { login: "Sign-in", reverify: "Panel code" },
    signAccount: "has an account", signNoAccount: "no account yet",
    signStatus: {
      sending: "Sending", waiting: "Waiting", used: "Used",
      refused_on_use: "Right code, no session", superseded: "Replaced by a newer request",
      blocked: "Too many wrong codes", expired: "Not used, expired",
      failed: "Not sent", domain: "Domain not accepted",
      address_limit: "Hourly limit for the address reached",
      ip_limit: "Hourly limit for the IP address reached",
      daily_limit: "Daily e-mail limit reached", held_back: "New addresses' daily share used up",
    },
    signSentAt: "sent {t}", signResentAt: "sent again {t}",
    signUsedAt: "used {t}", signSupersededAt: "newer request {t}", signWrong: "{n} wrong codes",
    signRefused: { suspended: "account suspended", domain_closed: "domain closed" },
    signNotResent: "not sent again: {why}",
    signWhy: { daily_limit: "daily e-mail limit reached", held_back: "new addresses' share used up",
               domain_closed: "domain closed" },
    signFailure: "the mail server did not take it: {why}",
    signAfter: "after {m} min {s} s",
    // the record of pages opened
    visitHead: "Visit record",
    visitWhat: "Each time a page of the platform is opened, the IP address, the time, the country found from the IP address, the page opened and the name the browser gives itself are recorded. The records are kept for {days} days and then deleted automatically. No record is tied to an account, and only full administrators see this record.",
    visitToday: "Today",
    visitTodayLine: "{today} visitors, {opens} page openings and {addresses} different IP addresses.",
    visitSince: "The count began on {date}, with {total} visits in all since then.",
    visitCounted: "The line under the sign-in panel shows these numbers. An IP address and a browser are counted once a day.",
    visitDays: "Last 14 days", visitDay: "Day", visitVisitors: "Visitors", visitOpens: "Page openings",
    visitCountries: "IP addresses by country over the last 7 days",
    visitNoCountry: "Country unknown",
    visitSearch: "IP address, the start of an IP address, a country code (such as TR) or a page",
    visitFind: "Search", visitRefresh: "Refresh",
    visitEmpty: "No record matches this search.",
    visitNone: "No records yet.",
    visitMore: "The newest {n} records are shown. Narrow the search for older ones.",
    visitDemo: "The visit record belongs to the platform itself and holds real people's IP addresses, so the demo does not show it.",
    visitGeo: "The country is found from a database on the server, and the IP address is sent nowhere else for it. Date of the database: {date}.",
    visitGeoNone: "The country database was not found on the server, so the records carry no country.",
    visitCols: { at: "Time", ip: "IP address", country: "Country", page: "Page", agent: "Browser" },
    solveHead: "Case solve log",
    solveWhat: "Who finished which case and when over the last {days} days, or how many of its steps they answered before stopping. Test runs by administrators, editors and case authors are marked. Points, times taken and answers are not in the log. Only full administrators see it.",
    solveRose: "The campus rose's petals",
    solveRoseLine: "{open} of the seven petals are open. An area's petal opens once at least {n} people have answered a step in it.",
    solveRoseAll: "All seven petals are open. At least {n} people have answered a step in every area.",
    solvePetalOpen: "Open, {who}",
    solvePetalShut: "{who} so far, {more} more needed",
    solvePetalCases: "Open cases with a step here: {n}",
    solvePetalWaiting: "Waiting for their publishing date: {n}",
    solveDay: "The last 24 hours and 7 days",
    solveDayLine: "Cases finished in the last 24 hours: {day} ({dp}). In the last 7 days: {week} ({wp}). Unfinished: {open}.",
    solveTop: "Most finished cases in the last 7 days", solveTopCase: "Case", solveTopDone: "Finished",
    solveSearch: "Name, username, e-mail address or case",
    solveFilter: "Status",
    solveStatus: { finished: "Finished", in_progress: "Unfinished", voided: "Set aside",
                   test: "Test run" },
    solveStarted: "started {t}", solveFinished: "finished {t}", solveSteps: "steps answered: {n}",
    solveVoidedAt: "set aside {t}", solveFlagged: "on the review list",
    solveEmpty: "No records match.",
    solveNone: "No case was answered in the last {days} days.",
    solveMore: "The newest {n} records are shown. Narrow the search or the status for older ones.",
    solveNoName: "No name given",
    solveRole: { student: "Student", academic: "Academic staff", admin_staff: "Administrative staff" },
    loopHead: "Suggestions from the twin",
    loopWhat: "Suggestions drawn from the campus twin. Each one rests on the data of at least {k} people.",
    loopNone: "No suggestions for now.",
    loopWeakest: "The campus is weakest in {dim}. The chance of solving a step of average difficulty is {p}%.",
    loopOverconfident: "In {dim} the campus is overconfident: confidence averages {c}%, fully right answers {s}%.",
    loopReviewWave: "{n} people are due for review in {dim}.",
    loopFewCases: "Only {n} live cases in {dim}. New cases in this area would help.",
    focusThis: "Bring this area forward for a week",
    focusNow: "The focus is {dim} until {until}. Everyone not yet strong in it gets their next case from this area.",
    focusClear: "Lift the focus", focusSet: "Focus set", focusCleared: "Focus lifted",
    hintHead: "Tip experiment",
    hintWhat: "Whenever the twin expects a step to go badly, a coin decides whether a strategy tip is shown before it, so the same person solves steps with and without tips. For each person, how much better than the sealed prediction the tipped steps went is compared with the other steps, and these differences are averaged over people.",
    hintArm: { hint: "Steps with a tip", control: "Steps without", open: "Outside the experiment" },
    hintGroup: "Condition", hintPeople: "People", hintSteps: "Steps",
    hintGain: "Above expectation (points)", hintHit: "Fully right",
    hintNone: "No step has fallen below the tip threshold yet.",
    hintDiff: "Effect of the tip: {d} points (95% interval {lo} to {hi}).",
    hintWait: "The effect is computed once at least {n} people have steps in both conditions. There are {p} now.",
    hintRunning: "The experiment is running.", hintStopped: "The experiment is stopped; everyone sees the tips.",
    hintStop: "Stop the experiment, show tips to everyone", hintStart: "Restart the experiment",
    hintEthics: "Publishing the results requires ethics committee approval.",
    pqHead: "Profile approvals",
    pqWaiting: "{n} changes waiting", pqWaitingOne: "{n} change waiting",
    pqNote: "People keep using their profiles while they wait, except that a change of role takes effect only once approved. What others will see is approved here. When you reject a change, the person reads your reason at the top of the screen the next time they open the platform, and on their profile screen. When a profile that was never approved is rejected, the notice stays on every screen until the person corrects the profile and sends it again.",
    pqEmpty: "Nothing is waiting for approval.",
    pqFirst: "First profile", pqChange: "Change",
    pqNow: "Now", pqNew: "Updated",
    pqApprove: "Approve", pqReject: "Reject",
    pqReason: "Reason (shown to the person)",
    pqSendReject: "Confirm the rejection",
    pqOwn: "This is your own change. Another administrator has to decide.",
    pqRejectedBefore: "Rejected {n} times before", pqRejectedBeforeOne: "Rejected once before",
    pqReadOnly: "Your role can see changes but not decide them.",
    pqRecent: "Show recent decisions", pqHideRecent: "Hide recent decisions",
    pqRecentNone: "No decided changes yet.",
    pqBy: "Decided by {who}",
    pqFields: { given_name: "First name", family_name: "Surname", title: "Title",
                username: "Username", unit: "Unit", role: "Role", bio: "Bio",
                extra_units: "Assignments and extra units" },
    pqWarns: {
      word: "A word that may be rude or offensive", social: "A social media name",
      handle: "An @ account name", link_like: "Wording that looks like a web address",
      repeated: "A long run of one character", caps: "Written in capitals",
      title_in_name: "A title in the name field", institutional: "A username that looks institutional",
      implausible_name: "The name does not look real",
      duplicate_name: "Someone in the same unit has the same name",
      unit_recent: "Also changed unit within the last four months",
      role_change: "Role is changing",
    },
    pfHead: "List of people",
    pfCount: "{n} people", pfCountOne: "{n} person",
    pfWhat: "The list starts with the newest accounts. You can search by name, username or e-mail address. Addresses are stored encrypted, so an e-mail address has to be typed in full.",
    pfPlaceholder: "Name, username or e-mail address",
    pfSearch: "Search", pfNone: "Nobody matches.", pfMore: "Show more",
    pfRole: "Role", pfTitle: "Title", pfState: "State", pfAll: "All",
    pfRoles: { student: "Student", academic: "Academic staff", admin_staff: "Administrative staff" },
    pfNoTitle: "Staff without a title", pfTitleNone: "No title",
    pfStates: { approved: "Profile approved", unapproved: "Profile not approved",
                incomplete: "Profile not filled in", waiting: "Change waiting", suspended: "Suspended" },
    pfAdmin: "Administrator", pfAuthor: "Case author", pfSuspended: "Suspended", pfApproved: "Profile approved",
    pfUnapproved: "Profile not approved", pfIncomplete: "Profile not filled in",
    pfWaiting: "Change waiting", pfClosed: "Account closed",
    pfExtraStaff: "Also assigned to", pfExtraStudent: "Also studies in", pfExtraClosed: "closed",
    pfExtraNote: "Only the main unit counts in the figures.",
    pcExtra: "Assignments and extra units",
    pcExtraHelp: "Up to {n} units can be added. Only the main unit counts in the figures.",
    pcExtraAdd: "Add", pcExtraRemove: "Remove", pcExtraNone: "No extra units.",
    pcExtraFull: "The limit of extra units is reached.", pcExtraSame: "The main unit is not added as an extra unit.",
    pfHistory: "History", pfHideHistory: "Hide history",
    pfMail: "Send an e-mail",
    pcEdit: "Edit the profile",
    pcWhat: "The edit takes effect at once and the profile counts as approved. The person reads the reason at the top of the screen the next time they open the platform, and on their profile screen. The edit is written to the audit log.",
    pcWaiting: "This person has a change waiting for approval. Saving the edit closes it.",
    pcRole: "Role", pcTitle: "Title", pcNoTitle: "No title", pcStudentTitle: "Students have no title.",
    pcUnit: "Unit", pcDept: "Department", pcPick: "Choose",
    pcBio: "Bio (optional)", pcReason: "Reason (shown to the person, at least five characters)",
    pcUnitKept: "Current unit: {unit}. It is no longer among the units on offer, and it stays as it is unless you change it.",
    pcMissing: "Still needed to save: {list}.",
    pcNeed: { change: "a change to at least one detail", given: "a first name", family: "a surname",
              username: "a username of at least three characters", unit: "a unit",
              dept: "a department", reason: "a reason of at least five characters" },
    pcSave: "Save the edit", pcDone: "The profile was edited.",
    fieldErrors: {
      characters: "Only letters, spaces, periods, apostrophes and hyphens are allowed here.",
      too_short: "This needs at least two letters.",
      name_too_long: "This can be at most 60 characters.",
      profanity: "This contains wording that is not allowed.",
      email: "E-mail addresses are not allowed.",
      link: "Links and web addresses are not allowed.",
      phone: "Phone numbers are not allowed.",
      too_long: "The bio can be at most 160 characters.",
      shape: "A username is 3 to 24 characters and starts with a letter or digit. Letters, digits, dots, underscores and hyphens are allowed.",
      reserved: "This username cannot be used.",
      domain_like: "A username should not look like a web address.",
    },
    psSuspend: "Suspend", psLift: "Lift the suspension",
    psDuration: "Duration", psDays: { 1: "1 day", 7: "7 days", 30: "30 days" }, psOpenEnded: "No end",
    psReason: "Reason (shown to the person)",
    psNote: "Note for administrators (optional)",
    psNoteHint: "The note is not shown in the application, but it is given to the person if they ask for their data.",
    psConfirm: "Confirm the suspension",
    psWhat: "Open sessions end at once. After verifying a sign-in code the person sees the reason and the end date. Their data is kept and left out of campus counts while the suspension lasts.",
    psOnlyAdmin: "Seeing e-mail addresses, editing profiles and suspending are open to full administrators only.",
    psUntil: "Ends: {date}", psForever: "No end",
    psLiftNote: "Note on lifting (optional)",
    plHead: "Suspended accounts", plNone: "No account is suspended.",
    phSuspensions: "Suspensions", phChanges: "Profile changes", phNone: "Nothing recorded.",
    phBy: "Suspended by {who}", phLiftedBy: "Lifted by {who}", phRanOut: "Ran out",
    phCorrected: "Edited by the administration: {who}",
    changeStates: { pending: "Waiting", approved: "Approved", rejected: "Rejected",
                    replaced: "Replaced by a newer one", withdrawn: "Withdrawn" },
    demo: "You are looking at sample data; nothing you do here is saved.",
    loading: "Loading…",
    offline: "No connection. You can look around, but the data is sample and nothing is saved.",
  },
};

/* --------------------------------- sample --------------------------------- */


/* ---------------------------------------------------------------------------
   The panel's connection to the server.

   Reach comes from the preview endpoint, which runs the real targeting
   function inside a transaction it then rolls back, so the number shown is the
   number a publish would reach.
   --------------------------------------------------------------------------- */

/* Where this application is served from.
 *
 * With its own domain it is "/". Behind a path — http://SERVER_IP/yzokuryazarlik/
 * — it is "/yzokuryazarlik/", and every request has to carry that prefix or it
 * lands on whatever else is at the root of that host.
 *
 * The base is read from the page, so the same built bundle works wherever it
 * is mounted.
 */
function appBase() {
  // <base href> when the deployment sets one, otherwise the directory the
  // page itself was served from.
  const tag = document.querySelector("base[href]");
  const from = tag ? tag.getAttribute("href") : window.location.pathname;
  const dir = from.endsWith("/") ? from : from.replace(/[^/]*$/, "");
  return dir === "/" ? "" : dir.replace(/\/$/, "");
}

const API = `${appBase()}/api`;

const BASE = API;

class ApiError extends Error {
  constructor(status, message, detail) { super(message); this.status = status; this.detail = detail; }
}

/* The server's reason for a refusal as one line: FastAPI sends a string, a
   list of field errors, or an object with a code. */
function detailText(detail, fallback) {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
  if (detail && typeof detail === "object") return detail.message ?? detail.code ?? fallback;
  return fallback;
}

/* English says "1 case" but "2 cases"; Turkish needs no second form, so only
   the English table carries the singular, under the same key with "One". */
const plural = (t, key, n) => (n === 1 && t[`${key}One`]) || t[key];

async function call(path, { method = "GET", body, form } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method, credentials: "include",
      headers: { ...langHeaders(), ...(body ? { "Content-Type": "application/json" } : {}) },
      body: form ?? (body ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError(0, document.documentElement.lang === "en"
      ? "The server could not be reached." : "Sunucuya ulaşılamadı.");
  }
  if (res.status === 204) return null;
  let payload = null;
  try { payload = await res.json(); } catch { payload = null; }
  if (!res.ok) {
    // The session is too old for the panel: the panel asks for a new code,
    // whichever screen noticed it first.
    if (res.status === 403 && payload?.detail?.code === "admin_reauth") {
      window.dispatchEvent(new Event(REAUTH_EVENT));
    }
    throw new ApiError(res.status, detailText(payload?.detail, res.statusText), payload?.detail);
  }
  return payload;
}

const REAUTH_EVENT = "yazem:admin-reauth";

const admin = {
  cases: () => call("/admin/cases"),
  drafts: () => call("/admin/drafts"),
  reach: (key, audience, rules) =>
    call(`/admin/cases/${encodeURIComponent(key)}/reach`,
         { method: "POST", body: { audience, rules } }),
  saveTargeting: (key, audience, rules) =>
    call(`/admin/cases/${encodeURIComponent(key)}/targeting`,
         { method: "PUT", body: { audience, rules } }),
  publishDraft: (id) => call(`/authoring/drafts/${id}/publish`, { method: "POST" }),
  schedule: (key, publish_at, close_at) =>
    call(`/admin/cases/${encodeURIComponent(key)}/publish`,
         { method: "POST", body: { publish_at, close_at } }),
  review: () => call("/admin/review"),
  resolve: (id, action, note, unit_id) =>
    call(`/admin/review/${id}`, { method: "POST", body: { action, note, unit_id } }),
  units: () => call("/admin/units/tree"),
  domains: () => call("/admin/domains"),
  addDomain: (domain, role, note) =>
    call("/admin/domains", { method: "POST", body: { domain, role, note } }),
  setDomainState: (domain, is_active) =>
    call(`/admin/domains/${encodeURIComponent(domain)}`,
         { method: "PUT", body: { is_active } }),
  removeDomain: (domain) =>
    call(`/admin/domains/${encodeURIComponent(domain)}`, { method: "DELETE" }),
  closeUnit: (id) => call(`/admin/units/${id}/close`, { method: "POST" }),
  unitPlaces: () => call("/admin/units/places"),
  addUnit: (body) => call("/admin/units", { method: "POST", body }),
  addUnits: (body) => call("/admin/units/bulk", { method: "POST", body }),
  editUnit: (id, body) => call(`/admin/units/${id}`, { method: "PUT", body }),
  participation: (caseKey) =>
    call(`/admin/reports/participation${caseKey ? `?case_key=${encodeURIComponent(caseKey)}` : ""}`),
  dimensions: () => call("/admin/reports/dimensions"),
  // audiences: the groups chosen on the cards, by key, for the cases whose
  // groups differ from their files.
  publishAll: (audiences = {}) =>
    call("/admin/cases/publish-all", { method: "POST", body: { audiences } }),
  publishChosen: (keys, publish_at, close_at, audiences = {}, rules = []) =>
    call("/admin/cases/publish-selected",
         { method: "POST", body: { keys, publish_at, close_at, audiences, rules } }),
  reauthCode: () => call("/admin/reauth/code", { method: "POST" }),
  reauthVerify: (code) => call("/admin/reauth/verify", { method: "POST", body: { code } }),
  reschedule: (key, publish_at, close_at) =>
    call(`/admin/cases/${encodeURIComponent(key)}/schedule`,
         { method: "PUT", body: { publish_at, close_at } }),
  reveal: () => call("/admin/reveal"),
  revealRule: (min_answers, min_share) =>
    call("/admin/reveal/rule", { method: "PUT", body: { min_answers, min_share } }),
  revealSwitch: (key, open) =>
    call(`/admin/cases/${encodeURIComponent(key)}/reveal`, { method: "POST", body: { open } }),
  settings: () => call("/admin/settings"),
  social: () => call("/admin/social"),
  putSocial: (body) => call("/admin/social", { method: "PUT", body }),
  visitors: () => call("/admin/visitors"),
  putSetting: (key, value) =>
    call(`/admin/settings/${encodeURIComponent(key)}`, { method: "PUT", body: { value } }),
  twinAccuracy: () => call("/twin/accuracy"),
  caseReports: (state) => call(`/admin/reports?state=${state}`),
  closeReport: (id, action, note, medal = false) =>
    call(`/admin/reports/${id}`, { method: "POST",
                                   body: { action, note: note || null, medal: Boolean(medal) } }),
  closeCaseReports: (key, action, note) =>
    call(`/admin/cases/${encodeURIComponent(key)}/reports/close`,
         { method: "POST", body: { action, note: note || null } }),
  revise: (key, locale) => call(
    `/authoring/cases/${encodeURIComponent(key)}/revise${locale ? `?locale=${locale}` : ""}`,
    { method: "POST" }),
  translate: (key, locale) => call(`/authoring/cases/${encodeURIComponent(key)}/translate`,
                                   { method: "POST", body: { locale } }),
  importCases: (files) => {
    const fd = new FormData();
    for (const f of files) fd.append("uploads", f);
    return call("/authoring/import", { method: "POST", form: fd });
  },
  interventions: () => call("/admin/interventions"),
  whoami: () => call("/admin/me"),
  staff: () => call("/admin/staff"),
  setStaff: (body) => call("/admin/staff", { method: "PUT", body }),
  signIns: ({ status = "", q = "", limit = 100 } = {}) =>
    call(`/admin/sign-ins?${new URLSearchParams({ ...(status ? { status } : {}),
                                                 ...(q ? { q } : {}), limit })}`),
  visits: ({ q = "", limit = 100 } = {}) =>
    call(`/admin/visits?${new URLSearchParams({ ...(q ? { q } : {}), limit })}`),
  solves: ({ status = "", q = "", limit = 100 } = {}) =>
    call(`/admin/solves?${new URLSearchParams({ ...(status ? { status } : {}),
                                               ...(q ? { q } : {}), limit })}`),
  profileChanges: (state = "pending") => call(`/admin/profile-changes?state=${state}`),
  decideProfile: (id, action, reason) =>
    call(`/admin/profile-changes/${id}`, { method: "POST", body: { action, reason: reason || null } }),
  people: ({ q = "", role = "", title = "", state = "", unit = "", openOnly = false,
              offset = 0, limit = 25 } = {}) =>
    call(`/admin/people?${new URLSearchParams({ q, role, title, state,
                                                ...(unit ? { unit: String(unit) } : {}),
                                                ...(openOnly ? { open_only: "true" } : {}),
                                                offset: String(offset), limit: String(limit) })}`),
  profileOptions: () => call("/admin/profile-options"),
  correctProfile: (id, body) => call(`/admin/people/${id}/profile`, { method: "PUT", body }),
  person: (id) => call(`/admin/people/${id}`),
  suspensions: () => call("/admin/suspensions"),
  /* The person's attempts that can be set aside, the latest first. */
  personAttempts: (id) => call(`/admin/people/${id}/attempts`),
  voidAttempt: (id, case_key, reason) =>
    call(`/admin/people/${id}/void`, { method: "POST", body: { case_key, reason } }),
  restoreAttempt: (id, case_key, note) =>
    call(`/admin/people/${id}/restore`, { method: "POST", body: { case_key, note: note || null } }),
  suspend: (id, days, reason, note) =>
    call(`/admin/people/${id}/suspend`, { method: "POST", body: { days, reason, note: note || null } }),
  lift: (id, note) => call(`/admin/people/${id}/lift`, { method: "POST", body: { note: note || null } }),
  setFocus: (dimension, days = 7) =>
    call("/admin/focus", { method: "PUT", body: { dimension, days } }),
  hintExperiment: () => call("/admin/hint-experiment"),
  announcements: () => call("/admin/announcements"),
  addAnnouncement: (body) => call("/admin/announcements", { method: "POST", body }),
  editAnnouncement: (id, body) => call(`/admin/announcements/${id}`, { method: "PUT", body }),
  removeAnnouncement: (id) => call(`/admin/announcements/${id}`, { method: "DELETE" }),
  mail: () => call("/admin/mail"),
  mailCount: (audience) => call("/admin/mail/count", { method: "POST", body: audience }),
  /* Everyone a search and its filters find, to be chosen at once. */
  mailPeople: ({ q = "", role = "", state = "", unit = "" } = {}) =>
    call(`/admin/mail/people?${new URLSearchParams({ q, role, state,
                                                     ...(unit ? { unit: String(unit) } : {}) })}`),
  mailTest: (body) => call("/admin/mail/test", { method: "POST", body }),
  mailSend: (body) => call("/admin/mail", { method: "POST", body }),
  mailStop: (id) => call(`/admin/mail/${id}/cancel`, { method: "POST" }),
  setCaseImage: (key, blob, name) => {
    const fd = new FormData();
    fd.append("image", blob, name);
    return call(`/admin/cases/${encodeURIComponent(key)}/image`, { method: "POST", form: fd });
  },
  removeCaseImage: (key) =>
    call(`/admin/cases/${encodeURIComponent(key)}/image`, { method: "DELETE" }),
  caseImageUrl: (key, version) =>
    `${BASE}/cases/${encodeURIComponent(key)}/image?v=${encodeURIComponent(version)}`,
  awards: () => call("/admin/awards"),
  addAward: (body) => call("/admin/awards", { method: "POST", body }),
  editAward: (id, body) => call(`/admin/awards/${id}`, { method: "PUT", body }),
  removeAward: (id) => call(`/admin/awards/${id}`, { method: "DELETE" }),
  setAwardImage: (id, blob, name) => {
    const fd = new FormData();
    fd.append("image", blob, name);
    return call(`/admin/awards/${id}/image`, { method: "POST", form: fd });
  },
  removeAwardImage: (id) => call(`/admin/awards/${id}/image`, { method: "DELETE" }),
  openings: () => call("/admin/openings"),
  opening: (id) => call(`/admin/openings/${id}`),
  openingReach: (body) => call("/admin/openings/reach", { method: "POST", body }),
  addOpening: (body) => call("/admin/openings", { method: "POST", body }),
  editOpening: (id, body) => call(`/admin/openings/${id}`, { method: "PUT", body }),
  switchOpening: (id, active) => call(`/admin/openings/${id}/active`, { method: "PUT", body: { active } }),
  removeOpening: (id) => call(`/admin/openings/${id}`, { method: "DELETE" }),
  setOpeningImage: (id, blob, name) => {
    const fd = new FormData();
    fd.append("image", blob, name);
    return call(`/admin/openings/${id}/image`, { method: "POST", form: fd });
  },
  removeOpeningImage: (id) => call(`/admin/openings/${id}/image`, { method: "DELETE" }),
  openingImageUrl: (id, version) =>
    `${BASE}/admin/openings/${id}/image?v=${encodeURIComponent(version)}`,
  holders: (id) => call(`/admin/awards/${id}/holders`),
  grant: (id, person_id) => call(`/admin/awards/${id}/grant`, { method: "POST", body: { person_id } }),
  revoke: (id, person_id) => call(`/admin/awards/${id}/holders/${person_id}`, { method: "DELETE" }),
};

/* Everything the screen needs, fetched once. Sample data is the fallback so
   the panel can be worked on without a server. */
function useAdminData() {
  const [data, setData] = useState(null);
  const [offline, setOffline] = useState(false);
  const [error, setError] = useState(null);
  // True while the session is too old for the panel and a new code is needed.
  const [reauth, setReauth] = useState(false);

  const load = React.useCallback(async () => {
    try {
      // The screen needs the first group to be useful at all. The second is
      // shown where it is available: an older server, or one that refuses a
      // single list, still leaves the rest of the panel working.
      const [[cases, review, units, domains, part, dims],
             [drafts, reports, people, whoami]] = await Promise.all([
        Promise.all([admin.cases(), admin.review(), admin.units(), admin.domains(),
                     admin.participation(), admin.dimensions()]),
        Promise.allSettled([admin.drafts(), admin.caseReports("open"),
                            admin.profileChanges("pending"), admin.whoami()]),
      ]);
      const value = (r) => (r.status === "fulfilled" ? r.value : null);
      setData({ cases, review, units, domains, part, dims,
                drafts: value(drafts), reports: value(reports),
                people: value(people), whoami: value(whoami) });
      setOffline(false);
      setError(null);
      setReauth(false);
    } catch (e) {
      if (e.status === 0) { setOffline(true); setData(null); }
      else if (e.detail?.code === "admin_reauth") { setReauth(true); setError(null); }
      else setError(e.message);
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const on = () => setReauth(true);
    window.addEventListener(REAUTH_EVENT, on);
    return () => window.removeEventListener(REAUTH_EVENT, on);
  }, []);
  return { data, offline, error, reauth, reload: load };
}

const UNITS = [
  { id: 1, code: "SDU", name: "Süleyman Demirel Üniversitesi", depth: 0, parent: null, people: 0, selectable: false },
  { id: 2, code: "mdbf", name: "Mühendislik ve Doğa Bilimleri Fakültesi", depth: 1, parent: 1, people: 958, selectable: false },
  { id: 3, code: "mdbf-bm", name: "Bilgisayar Mühendisliği", depth: 2, parent: 2, people: 214, selectable: true },
  { id: 4, code: "mdbf-ee", name: "Elektrik-Elektronik Mühendisliği", depth: 2, parent: 2, people: 186, selectable: true },
  { id: 5, code: "mdbf-mak", name: "Makine Mühendisliği", depth: 2, parent: 2, people: 158, selectable: true },
  { id: 6, code: "tip", name: "Tıp Fakültesi", depth: 1, parent: 1, people: 232, selectable: true },
  { id: 7, code: "iibf", name: "İktisadi ve İdari Bilimler Fakültesi", depth: 1, parent: 1, people: 240, selectable: true },
  { id: 8, code: "hukuk", name: "Hukuk Fakültesi", depth: 1, parent: 1, people: 50, selectable: true },
  { id: 9, code: "egitim", name: "Eğitim Fakültesi", depth: 1, parent: 1, people: 236, selectable: true },
  { id: 10, code: "bidb", name: "Bilgi İşlem Daire Başkanlığı", depth: 1, parent: 1, people: 38, selectable: true },
  { id: 11, code: "oidb", name: "Öğrenci İşleri Daire Başkanlığı", depth: 1, parent: 1, people: 74, selectable: true },
  { id: 12, code: "egirdir", name: "Eğirdir Sağlık Hizmetleri MYO", depth: 1, parent: 1, people: 40, selectable: true },
  { id: 13, code: "shyo", name: "Sivil Havacılık Yüksekokulu", depth: 1, parent: 1, people: 74, selectable: true },
];

/* Sample fallback. In the system these come from /admin/domains. */
const DOMAINS = [
  { domain: "sdu.edu.tr", role: "academic", is_active: true, people: 412,
    note: "Personel adresi. Akademik/idari ayrımı kayıtta beyan edilir." },
  { domain: "stud.sdu.edu.tr", role: "student", is_active: true, people: 3980,
    note: "Öğrenci adresi. Rol alan adından gelir ve değiştirilemez." },
];

const CASES = [
  { key: "2026-W35-voice-clone", title: "Sesi Tanıdık Gelen Arama", type: "weekly",
    status: "scheduled", audience: ["student", "academic", "admin_staff"], rules: 0, attempts: 0 },
  { key: "2026-W34-fabricated-citation", title: "Var Olmayan Kaynak", type: "weekly",
    status: "live", audience: ["academic", "student"], rules: 1, attempts: 412 },
  { key: "core-01-family-health-query", title: "Annenin Tahlil Sonucu", type: "core",
    status: "live", audience: ["student", "academic", "admin_staff"], rules: 0, attempts: 1840 },
  { key: "2026-W33-exam-question", title: "Sınav Sorusu Nereye Gitti", type: "weekly",
    status: "archived", audience: ["academic"], rules: 2, attempts: 268 },
];
const UNREGISTERED = ["2026-W36-biased-advice"];
const UNREGISTERED_CASES = [
  { key: "2026-W36-biased-advice", title: "Taraflı Tavsiye", type: "weekly",
    audience: null, minutes: 12, dimensions: ["boundaries"],
    preview: "Aynı soruyu iki arkadaşın bir sohbet modeline soruyor ve farklı tavsiyeler "
      + "alıyor. Aradaki fark sorunun kendisinde değil, soranın kendini nasıl tanıttığında…" },
];

const REVIEW = [
  { id: 1, reason: "unit_change", name: "Elif Kandemir", unit: "Tıp Fakültesi",
    role: "academic", detail: "Eğitim Fakültesi'ne geçtiğini bildirdi", days: 0 },
  { id: 2, reason: "unknown_domain", name: "Mert Öztürk", unit: "—",
    role: "academic", detail: "hastane.sdu.edu.tr: kural tablosunda yok", days: 1 },
  { id: 3, reason: "duplicate_suspect", name: "Ayşe Yılmaz", unit: "Bilgisayar Mühendisliği",
    role: "student", detail: "Aynı ad ve birimde ikinci kayıt", days: 2 },
  { id: 4, reason: "name_implausible", name: "aaa aaa", unit: "İktisadi ve İdari Bilimler Fakültesi",
    role: "student", detail: "Otomatik kontrol işaretledi", days: 4 },
];

const PARTICIPATION = [
  { unit: "Bilgi İşlem Daire Başkanlığı", eligible: 38, finished: 31 },
  { unit: "Bilgisayar Mühendisliği", eligible: 214, finished: 142 },
  { unit: "Eğitim Fakültesi", eligible: 236, finished: 121 },
  { unit: "Elektrik-Elektronik Mühendisliği", eligible: 186, finished: 88 },
  { unit: "Tıp Fakültesi", eligible: 232, finished: 94 },
  { unit: "Öğrenci İşleri Daire Başkanlığı", eligible: 74, finished: 26 },
  { unit: "Sivil Havacılık Yüksekokulu", eligible: 74, finished: 18 },
  { unit: "Hukuk Fakültesi", eligible: 50, finished: 11 },
];
const BELOW_THRESHOLD = 6;

/* The same seven marks the badge uses. They scale, render identically
   everywhere and already carry meaning in this system. */
function DimGlyph({ name }) {
  const p = { fill: "none", stroke: "currentColor", strokeWidth: 1.6,
              strokeLinecap: "round", strokeLinejoin: "round" };
  switch (name) {
    case "lens":    return (<g {...p}><circle cx="-1.4" cy="-1.4" r="4.4" /><path d="M2 2 L5.4 5.4" /></g>);
    case "keyhole": return (<g {...p}><circle cx="0" cy="-1.8" r="2.7" /><path d="M-2 5.4 L0 0.8 L2 5.4 Z" /></g>);
    case "brief":   return (<g {...p}><path d="M-5 -3.4 H5" /><path d="M-5 0 H5" /><path d="M-5 3.4 H0.6" /></g>);
    case "cite":    return (<g {...p}><path d="M-5 -2.6 H1.6" /><path d="M-5 0.8 H-1" />
                            <path d="M1.6 -2.6 a3.4 3.4 0 0 1 3.4 3.4 v2.6" /></g>);
    case "level":   return (<g {...p}><rect x="-5.6" y="-2.6" width="11.2" height="5.2" rx="2.6" />
                            <circle cx="0" cy="0" r="1.3" /></g>);
    case "lock":    return (<g {...p}><rect x="-4.4" y="-0.8" width="8.8" height="6" rx="1.3" />
                            <path d="M-2.2 -0.8 v-2 a2.2 2.2 0 0 1 4.4 0 v2" /></g>);
    case "edge":    return (<g {...p}><path d="M-6 2.6 H0" /><path d="M0 -4.4 v8.6" />
                            <path d="M2.2 2.6 H3.4" /><path d="M5.2 2.6 H6.2" /></g>);
    default: return null;
  }
}


const DIM_GLYPH = {
  verification: "lens", privacy: "keyhole", prompt_design: "brief",
  integrity: "cite", manipulation: "level", op_security: "lock",
  boundaries: "edge",
};

/* ---------------------------------------------------------------------------
   Institutional marks.

   Embedded, so every screen ships as one file that can be dropped into any
   host and the logos load with it. Both are quantised to a few kilobytes; as
   two-ink marks they need only a small palette.

   The wordmark has a transparent background so it sits directly on the page.
   --------------------------------------------------------------------------- */

const LOGO_AIARC = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAaQAAACdBAMAAAAJYBHXAAAAMFBMVEUAAADCAgIBAQHkCgqzCwu+AAD7+PjHHR3UVFTJJSXoZmblnJwAAAAAAAAAAAAAAAABp25QAAAADHRSTlMA/PwRBfoHoFtfFiB0VWfEAAAUlUlEQVR42u1df3AT153/SO/5yZKhaJsmEKe9qkrDXFNIl67GSVynWcbb9Ca9Dm6voQ2DwwaoDG5a7GkSCG2C6A/AZHoRbQ4KaZol+AiFu6m5NvRozHR7ceglhaJekiZDp46YSdOmMWeTNjZsVtL9Ie0PyVppJQvkzPn7D6u3b5/f531/f9/bBZihGZqhGZohi6gkAQBIv8QDrdK+mSW5xOQp34X/AjBPBgj5BubJOJBM3596h6MWOY6LiQD1cVwzDXDcXHlaz9fros9Y9p8FyyjNIEOhYVpjoi76BI0LHW/jbX26S5W30gXQ6XSHZJtgtwhgqe1e9057z4Pa09D9fyU6gIPKNBY90+IR8Vj+ncgsNXfVq2CdqgKBruQ1Kj71wtXb3hlcWnjsSx0A3r7VgHgCX7o5e9kFAE0DuXvPAU8B/6pMey4R8rU4AHjPGt7oBr9t1uvUDwzA92GPrkLKNDwLPBZLTHcuLbw+nnVC/55rOH0GyMZBGMx19fxSBzAYyMzS3xGC1wyqi3TQ0B/F0wM6mO9yh3IXGUiD7wAjHhyDDtWcKYn2iGijkiRJuZgVUK2n1JLRBhNBEVGoSG6tpy7xZyAel4HvZGUqkJ6tUz1flyh9Q8/dgz6Ndcnuatf29fXlYGgZHW2+b14tCIIgQKxkRP+ewPewW/6R4t9J9pA6B0RUQialIrBUQUYLQF1yl+mXKqDzsfS3sGHJy5s8MXa/p56QRBV6VpXGlfZjkH+qN/YL2VtJF+PIdtgXII+GYrF6WzwVOH8wq15PKjwPnWZajhtgy5OFSD4K/zgANACQf1A/SMHFypA59Z1f5gF4j7t4nmmFXFLmkAkNAN4G8Fg9uRQUMZQ1A7q6uVP8pcvn9XChWZd/dmDFU0u1Dzx4eMWPV3Qq9YN09WuqESZIkh6KL3L5fCjPchIotBu3YylYnMme2/GzVYlUok6QHmU7NsKMf37BVzdaCp29UXvDnoWP1k/wtLU/2QEAmYnrkypTPwCkDXWxCisnnEswoSQAJmP/6/bWO7dEsadekMhNn85dTYTE5xgABD4EAD7A8LUJAQA8L+rAQKGnZgB4zyEwymfM0CTTP+sQlHiiPpAUJRI0pAfQlPfo3vGTAIBGP9RXsD+g68uzyu4DGBIAIHtNs6ABCJ4DgBN2Lg3U0eJ1mk2bEwAlOlo/tCgIIPOrONCzmlBdbP5YDMDor5JD6C82mBo4jOXwf8U0h99RLu/33HOJ7YMZtq41WtIbRTxzljXCDFtFFUv6qRXHUp2SEb2AS+lsjMG4ERowA8hznqax+nFpg9WkosGnA3oubBBVSvp1rw7drH3pno+cLDIYvyGJh+D15Yrmb60CGrdhnlwnSBa1DbW9P6F+LU7VbKY0KOKZBYnWxQ9DlwBAH4LeHSo2z+DrfWAA+UT2Z2MT9At9eIhP1EfwzlAjhVDb1O92kgY/RJqLJtjuWII0+CGpYrbB90a2Kl4geLz/V77gCPNlzfaFhi+dS837026fXCddOpOXOKXAr+827fPaLRogdlkNfTm7XFSX2Lv/mBUA2lQXXbLMQ0/caDu7kU+ApJoeyFr1N19U+ARAUk0PxOIA8OY9JLd1UQiJyUoBJK7jkrvaoiQAsJlpwheoHTWDUW/YoPkA+EUcN5f4r8r1aryMejhursLXyTxIVtvKZQCwPLAnO3N9LCtlutEQXWpqR9p86LTpagtIq5fgVUth42IYAKJo+Lc8wUtdfukFb2qQmJYPaVqYh6ltrWhIhuwSeGAMm/IzxMbdoxvwziQZAMQdRcwDVzfzMEVSAGBs7vrzu/KH9/UAiemrS8yF8SquS2RR0OiQObvxSOmCBOu/Pdd97MSkW/KHOMcHR09elCVi+YLXECzWKSI6x0j97dXcqpZL0T0oqEEWRuKeD+rHR9icBTlMvz6XCkr/1Rd/3veQzaTMe1IBbj1SXA90gP30FYOja2xrldYB9uT/lrCgnrUpF5DCeb/SydKYxHNJMFPw0Nh0LhUEHoq/QP15/VZce1yhyyePw1pV9r1hmx8bNa8CLQW3ilBjdhuiIkgAhmXFjqkAXxTaz0aYL7eSnnef83Ad0BRKZ4s2w64C6IvSyftu4vG93fZIZtCEFJj/u83bC4KcSTRUHSQj4kaJSLyxMKuldLZuN7I61dH1530Fx3bITb/eEoM0aFasqT5q3nquS4E0WHqvrkou5WOalC/JmU0jMP2Q73jDZZuxK5EPybj5D0k1v6UpquRN2YLEn+5SJJTbeqwakh1TASTxMzGw99ktryenS5MhUd3/WoEmPRjLF0YTEmmMKi42G3KQqnC1zgdaxq7YcmFrgphcSiVoZuuZ4n11OhH/ql30+K3LqMO29sLeu11tn7gy4uGircMldKlpiX1jZvGp+CRdMpngPbvACiwo8xUqisElSv2uEFXPpVyxuKgPDY4sVmD598OHvxoJOqqAdtfT1o8feHqcOur3P6xWMLuquJQWFScuCS2Ndrve9c+aI5cAoyoDIOBhkziR41LAw9xhmQqXvM7e9uRJT/Mnjn666a2rGl45/NkD20oWvC48agZG1y78qRMnbqcHa6TrJSWvVGifOTCxB1pIU7DXR0tH4fealmRWsM2p06PXinVJLizBv/Mo/3ILCJh8mDftiOX1B217v5Q8b8jdr3/rNCAhsUuRL5XirXJlovG53y+BpnCJd5lAbao/ZF2eNzY+L1BHffEQqtcS0rANRshlegH4x+RRwGtC11k03pMd5O+SmkLbcnzSxVDurOKjnh67WchVfgcBQO8cuFhcosM2UI5mHCB9nTuW3njkygyJr96RO4Q53oc+E/J/HDVLhOr7c1yKL7bE0TqBkfs9ptrRthWZsq5WWyEKFwZFk424A0yr/DBbRaPpOcVnzqaynG3KY/TK3OJ1ARAXWbGgyd+aGXFXPpwsTPAJ4SRJkYUJw4SnbCk0WTRrcdzgkj+VkxVLX8TjDz+51TbeuCLaELGVodF8VQvaUsAq6njhKrlUANrcVKP0LykAIFZCAra7A+1j3CgAzwkAAZ8tn7r7RaW2Fo9N0Z0ZQQP/kqED3uySpqxCtHjz5wDbyWGaMRlI1XX3oN1TrpxSGZcsAzE8BS4BvaZ6LFEAQPYMWLHsD+T8qMgMGcVnziqdFyt6mCKJxvkcig4eAMQO03ZlWEH1yJQ7qu5Z2IlpCglBU+OzZYp40mxY1lJgn5dZFu1zroqcFUGS5RpBspxnsAcAguaxKvGygr9h/WzzLriIYWvNAkLjoscUrj8UQBI7DAum3lZV9FC6RqysdDvXQGumhOGZXF7scbbNYybu+YnKITGtTNVbcRfnBW48Vrqas9eQPDERy8OooxCbvNd08FoVXNJcVfLLUkQ/1nTdJyecO8R7CjMgZbLrMyO8YrFeBVzSw1NHRE80bd3+8suluEidJ0ec3jOk6gp3rxjlmQc9HJo6IqKviW6HVKrUK1b5zoY7g+tF5RlRaXq08UcK6GCp2qiKi0leS4hrgygQXUspqn91JlU7SJpcE0SYf0hpq++7QJbgPV6T8UiTLKqYJpBqwyQsoHVGZEGqUWSUaq77G2i1jvFYXKw3JGrYu/fWaIlsclek+CEVqehcJEi1Oo5FM7qt+DJ54oOXjkt5NOwiUXfKFqw6oni8K+jUza+qFx+STadendqAuln7iDl2WhS6+ObBlq+mtakEWSFjA0IPxIq+rxk4ePBg6yUWvKRzglEekWjKmnizUvQAyvhSQJy4BEZcUexZ01RINeQu1FPzySq190vlh7SlpwPOPB2rBq0uJuTaQypPwUqXtKydUK0hg2KVkEpUtlysUtIx47YDj1sTVspKhmHv1aRaDy5dBAqaFmx/9a7WecVqkyUCHQnTiZVbedVjVvmpu/dR6vJxlzETCB0rN0vF2kBKvTB9BS9oGcZg2TU3lVLXvi5WCUmpybRLeDc2bv2JgbKydMHy44+obiwUrQQRc5+BUN2xIAfNawSCOiu/fn5zy2xIj8X6peUmqoJDK+Oks3Jdsq280wlXy37INzmtaOSUubHpJeUqQsxjvMAHXdy1/XeKlZ8sdW0enGM8S0rT5VZXF9/n1EVWNpt+KVO2xjXe8nvTKA61bWUbnLWPbEjZIcnmcyWONFRiwtXn/hgp/teVxrix7m3PleUSApZA6Kqo7nbu6fPYuWSTEa8jl1xYR/mcWfIad/qGRbev3wwIvri9/JAeWxVNLXUG+ek8wbM70fc6ZLX2HYDXHBlpnhASdzR+uEiHL657wnZ+orl80U++U3WZ6/vydSntMPcKTfSqO6wFFdVia3NfgNqKKaHyYRt9YnZNj0U5Lp2D7nv2ByxMtMincQalQdsEWUf5P5W57veV1W9p+bi5CDkaPGY7OQO9mJDkNbn5pk+q+0y8mqxW05KVPOW4AuMLdNH9MOJSN51XbaHVQKrw65GnHe90V5CwUnVszEU3kqlOlyoK7NLOt1aTd7kepu3Zg+OuYpZDq/UquOTuA0rlu+oZ15JH1ei4u563VyLNNkh31IJJgKa4NU+6/1sue7YsVcUqIDElWQMmAbhNpm7+viSyW9rcBleP9VSAydrYdH38rEyBec8ufajs3xelweNrXfMT1347VtTLlY3bXGFKv1qmdLnq7z+vqxSUOhskKqmDrC/Gu174xLX33KtjSILoApbHOY4rSvkxTtEjhlTv9pUzoGxVS4ftYIb1tQn2enFDfpN64FS5l919I8WO6w6X2m9JJ11FGbqwEwf/8BdnVEyetbCD8pW4wtTTyhfw85Njbl7hn3weK+r0WFRTXMZ6wmwV7Is3FI9jNjylKSAFGaJgrrTz595EFYjSG3dkHLlU9NlyK+cyFiSkvZTQR/ZVFqwYg/aLqIpkZ3mpKAxc5TSzliJmQZh04eChSpkUATM0QzM0QzM0Q/9f6GJ6PcI7/ajZ7CNApIqBaTvvbh0CEbFI50vPpYs3gybBHvASQSmVAhqRqVwiemUMyDvxpTxxH/WvLzy38fGy2STftb7gNCJx4JJ//b3oWm+E9QEMJy0UlA4ni+SY+VPWm5OPO6RM3hBAJ41w+odI72l7AZBGCDc2R108crp1EICE0ZORK/4ya0jUVSpmziZAFo8kpJGElDmbAHo8PZm/Qlqh/FLEL1KQMHjHEZpZPEKv0EbeM8oNRq44QhZjRSfoxB4/a45vElcrmWP0ltcbf4eHbz2y6gwG+xXgGRd8XRlm4fmOd8MMhVzaPJf6uAEgrxzcGwRgfHGEFNwEASD2fuaq/PqxZ24BH3OL7ufmopeLi7mmJu6befdRjkv4YVjDaSuzkxX7rqDXacsisP4jq7989IY5wTe/e9eVLwX7gDVz4t+655PC7L99Z51/y+bXG2+IPY+7r9z4Zf+2NY03xBLs+G/RCP9X3gz8yxrfnPsb1mHOG8r6N991459e8Sw6tejUjS+d23bgVHzTRiAD7amlwNgTiffcs/Vvsz4YTT3xP1v/8xdky9b7cN/2u4+W+8AWY+FwWEY4HIY3HA5jZTgcZuH5chiAjHAI2VshbwjhcDhkcOnnXE8Xd4TjuLlNXM+d3EBv8E6O45QdHMf1cs2M47irWlgTd6+PU3o57qoWkBu4zdxqP8fNW8xxc6O9HHfFZzhuLTfQy3EHOI7jOG5gMcfNlUEbOW4bx8X9HMcpmznuQW4L1xzgOC62+XJurp/jy5kHTUsirWD4VQDpV5OhH358GFoym6IrQBLe9KsAEGLsVZtmviYf0thnsUkBEGIA8PiSCSTBxnFAztBrRnvSv9GukfuXsTXKY0r6N8ApvIY2YM03vKPjWoOy4sJbA2xUAcDOB7FCxhYkvUvGtQ4FgNyXAb7vewsJsG0heBD9PBuVd256Q6Zlil5ZugNJ5PbENIApXgBYmc52lgHvexGCF6c1zdy7lXFZMC2Sj2RFIKkBQOr6tUCPh2C9mB4X1icmgK/yGdGzgu6V0xl0LmP7kAD+FP3vXd3owN6v3CZntSAz0QE16LsbePr67DdIKY81QOLCp6CAdsl0u++bonab0hDpUr7tCpICQA4b1S89HALSuc9whHL7SkkAYN5snxCg4GwyndCfzc4py6XDGxUAuA4kjsCBPSqATjUtpxVAXAkkeC2F/cA/CfduVPBWDLufAjKGxyUAj+Qj2SGg78weilNvkZEReB0ZGYAknwj4VruCBACPpz9uOKn0MJDbZvciCSA9PAykkyEtNCwCUIPa8oPAAU3Z6MM/DphcSjRm/0FqDCmsCwGgB7TgMuhzfnwuhUQSAeoFUifHAhMgL+6SU0rurZjfAikgASQCuQOjJHoGCAVGfyQCLyVwXnsf2KFDNzcqa3TXkIzNmdDp/LqQNxyC13pGAbBvKZ6U2WovxfMePBuE+aJfWrdV1sZEP8C8EHkBR3fvp2AK+ejXMwBEpPswcPgNeKHtHigoHOa+qDDepwDB8d07OgAA9+ORqHbfruW7ceX3iuzMFoeU9oYBeMNp+Q5vGNCSuXgiBKST4RCAtJdlL1IZWccK78eWs73Xyd9X8FZPtu9rmrVrm5b3KhPA+DWy+nR05/kNfp0S3HWsR5MBmT8fw+e1B5SoDxvyIfHnY7a4olvekDt2oPWMr5C/v1FOYMMDFbwpxbL+lGVZZC/BMjCDcVmcLNICiL3NPFjrnfNooJUIssBDaBEUoTUg8O0CVgmrBAAtgkAI9rXKQECISCSyTxgAE/YLA903ziP4ibBKGBBaCBF4obVJ4JmwXxgAiMATIvBoirRgXytpEvYRYYBFPgahXRBIRdGkDYd3folYXwR4wrggY+t3c81GtM8XRAuFQUHBILvmtbrYi+anmFPYIIWLl1xzXJJuAfVz8VsYx3ExPtBO2hHhidQi8ZF2IvFURKQ90g4AERFAf7sMEIkHkYgEMIlJVObuFUAlIoHyIBIi7ZB4JrVIAIiU7R6QWhARAYknEph0K08lqZ1IFy0to8IA0C3tr/L5wDSulFadJ9XuvzWq1Ujko3P/jFXe5lPVPn75n2fKGzM0QzM0QzOE/wO/a8fV8D+x6gAAAABJRU5ErkJggg==";

const LOGO_SDU = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAHgAAAB4CAMAAAAOusbgAAAAP1BMVEX9+PjgBxIAAAD0nqPrW2T////nOkReXl2bm5vS29vj9fSsqanve4L4vcF3c3MsLCsAAAAAAAAAAAAAAAAAAABCn3IqAAAAEHRSTlP+/gD+/gL+//9fqR7+/w7/M0+lcQAACfNJREFUeNrFW4l2ozoMFZViSALN///tsxZvWAaS5p1hOm1WX2tfLODn6vW83eTvL9wfD6iux+MOv/LWzT5y5YJrH/vVJe93hUSkfCEq/P2u2L9fBH4yKggoUpicKxAK+FOwvwTM6zzvAppxwENncMP+ArAQ+6hR+UJGX8nHvgQN57D3BpXkIcTfzNzId4p/qMV+sLiffwBmaTFsTShCAZ74LQJa+ZVK9nFLEfoGnwI/d7BRtDStQh5gBtadUCt1g/4IOH7r+ciwKI8AIgJmYBLCUd/vhM2y/n0fWLi8FQpUtBCiSOODTYBtM6wBNWOUAXRMNAxxn7XOGCcj3QQmXwZWrgvwXsORoSPRt7eAhVylISgr9RnKtRkwCn8Fcidifo2VbWOif68D39hyKWmJ8BZhA9FgpnmKKsbA/Eh9SSti2ZZx6jEwLHBfewJUa8gTkXdEiU9gFQpBtJqyljfKn3YSIgkuMrj0Fq3Ka+vSrFysx4TiSvhHONIAywtreeYKGhzce72MqlGSItPiuWmsNJEywerlMAr6dg7MuGujKKjKAqxLNI0uqr8QTONwGiKDg0t7k5w2IRtD9tdoUTjuBqn/vKoI/5b3VgcZznCFgkppCcG5qigS9cMUrnyRemQ4xWWOpRd91BabPSmas9EdBPbwe92GvbtakwMo16ZPwwGqYQdF3hQ/2vla9HOn2zXw70+KReDQfQpboFW1CaF2ejEhvPnANzZg0YUcFBp7uXZhpRggHsT0I/qwEfDPw0KrfIs+gc3QaIj6e+2RoQr7d8siSMyk9ghvXiFH0qRnvWpDrVhU9BhLJoXw9kXmthR3LQGnhKoCXDtoUhHRCFf2xaEZ1kBjSSsu25RZdsVsqCw45a3pK6huwKNHJWHuwSU667PGKrOWwmxIAn6m5EYdgfnZ4BMT6wksaT0NkRW9ONsVUgWWgJNGi5sqOQX5uDEN4O3hOiEOxWGamkSuoaowGxpGq0QwyWhArwRHjlerVGya8UmY7mnO8VKtmrIDS8AlBEuWpvsdMJCZEYGDBmdSj7hasrL7sHlwThFVSI8auCI4bXKsVxmYsxD5QY1ChB2PShaC+j4/1GgBFcElvgzt19aRVTABT5KGTVrJOFYVF9qqDF1JhorgHNssr+y0BbEk2SLTiTOCGLa2vG/sOQS8q8JRMymoJYxpl+QpNBqzFHhFsqhr+XUAz7SC5ae6fiVlUGfZ+MrNFzBlw7W8D3PhZP7JM8Ac3cnK2hAV+2nAD43cnDJsls2iq1iZM7zQZqakG0BcXTe2at6lVbSanpDMbvtZnDJukDyYB0zZKEvMRstCk7f1DZC3QMk1sX5BbUuaJjE/cGBKmJFJkSz4TcUo1t7lRAlq3kRFvRj4gVXkpaH3rQJOZC/JL3NP9ppPctgXV6JeYOEhlXs4MKWc06gGU4CafpymMa8xGeikJaT6TShGTLnPEUbBXcxIHT5URXHCHyQOyQ6EkavxGjKnqXbXB8Ck4owsytn2Nh0CY1XNCcOY19GcLDeSQBPGkT0xhHLTJy1oATCMgFOwwEQ7MapymrTWT0ZzkLdm4OwFzYCzcpHrAZhHpXR9JuCStq/D7K5ye6XbU/ByjPGcrTqJ2l9DZUxFFO61FoFK6E0FTtaMMNSQZIDWcGUhw09tTCdpNGVHvSFiS2fWrYG3TfVtJJwzjR/4VUeVxE6HeXS2p2L3xfngmGFYii+kTJv6ylXBccjpQjIVDmPV5zzK/y0GhaJdYEq96XZEAc8qMok4cKKKfg6UOBNhH1BeEX85FLG+rcknSedHtHUj6s4JBqlulb9EYOwaAGdcTqkKeYV0GH877Ut8F7StsYFurfydMNWpEwuZ2tYp0tAYs+rEfCEB074X2H1rC6l9lTMBTTMbBzZJ9rXG2gJd4NwcQmOZ+kj+DpnUWsFSNn11s6KbtHGy0sQW9R9h6Ls6eZJ0aLcdSwq5nDxYOYDBPEDV5UGrYvRpMB27CFxk7MiImHkphhAFEnYW/8pMzG4RB8CNtVAPPErWWHuD5dvt5rHEQqy9iedBeOuIuAdmLgU3c0l9o1QtNcaTW+Ok7A+oHfseGE1N1P/sArDruDIl0BrUVLrDWmaQLsEbdVhtJYpogyRBEAKLZhq6aqrtVDpnNDXJliSbSHYuhQ6rXeWitkWMAxdNmDNf0oppk9pjxWKn/D94fEMrJmtglOZI8al+dzZrTuKAGjgVVoYsCOsZ7T0XVmaEyeVK25nCuK1V5VOY+W4nAyaP1Ypv0nMSD5hLFcszLwcJDkJrlcegypTq4IVkBQy6dVf6a8BND5zOG4irUcs+kuhiuzGUY98Uj0uSGdfYThIBpRitNkQ7KH8vEbA008KjlHTraepTVJStBqlXiGUE3KU+OdnL/ZfzRrx09sRldLivBS4me5LehpodY7HNOW6wdFmPu08s80H506S3ltA3bmRPRqIir0pcu9HkbW0+FXFK6O/gHJtVqDNfS6aoKJgjkrizeYHTNEBLmB6Y2qVqwNlkSG6Cw59eljGnp6Zo+3Fe3+Nm8RaKXE2IqJ6Qe8oi6s2p2rBTpyUDJ2S8Dtyv/6haEX5uPDt6PS9DtWdWz6cEayviWR2C9CTvl5m93ZQXXOXCntPcfPnxeF0EOM8OxHxg6fNR+VK3m348XldSXhroVscvAaPL6bqlOMo1lwrHHs7Fchb5mW2LVyScWoqpiXrgRArykoAX3k50LMyPZRGJCLUvv4HR0GRN1LptPEivlzlBZn/C/+AVr9lIXcRPL69TgkvbuDkK2evXvETa5iUHvETx67WoO+H3Xmy+y+u1UwhXs6pGua9exmymomJ567mzvi0iDkfIzjBDdTTgk+wEgUj9chasa1X0Vy2HIQOSJ/jsmgu/3UWr458ByZ8iSyhdfNz2wGtEcgD4A7a34v6IrxxqXsqx3zg3d23YO8b9Hs0ebn+MO2L253L2F+sOrndH9R8NYhxHhmlwVN8MJ/wZebiQM5xQjWP8WcVGy7jjGEPN/mwA5YTR/sjNn6BHsAcjN9WQ0WCG+Y0hI2fnwyGjaqzKva6OVQ1wD8aqBoNkF8nGoy+eDJKdI18YnTtX6IvDgt46R8OCLr2nw4LOeOTfr0vjkd1AaE/u6nDgbdzzEViHb5gOYPQ8ZDqy3jdGYNuhX28lymDa3IX9lHMTV68P/TZjzp6G2nyT4EnbJkwD9/zmmHMz2O2ITH8pMMmY64jidwe7+1H23RCw3TGQmYwwIPfdUfZueH8vYp43WzU9maZudD9lTZ8M7+9vV6iAgzmwoG6sH5k1iXx4u4J3g0ZzfguF8eR1rD6+QcO7JaUA5pmiYJP9NH3vlpSDm3CmPB1sh1701Ztwxrcdpcn1/W1XX7vtaHCj1Thifu9Gq394a9k/vJnu/7h98D87uFZu8X04zQAAAABJRU5ErkJggg==";

const ORG = {
  tr: {
    university: "Süleyman Demirel Üniversitesi",
    centre: "Yapay Zeka Uygulama ve Araştırma Merkezi",
    credits: CREDITS.tr.heading,
    people: CREDITS.tr.people,
  },
  en: {
    university: "Süleyman Demirel University",
    centre: "Artificial Intelligence Application and Research Center",
    credits: CREDITS.en.heading,
    people: CREDITS.en.people,
  },
};

/* The strip that carries the institution's name. Shown at the door and at the
   foot of every screen, so nobody has to wonder whose system this is. */
function Colophon({ lang, compact }) {
  const o = ORG[lang] ?? ORG.tr;
  return (
    <footer style={compact ? S.colophonCompact : S.colophon}>
      <div style={S.colophonMarks}>
        <img src={LOGO_AIARC} alt="SDÜ AIARC" style={S.markWide} />
        <img src={LOGO_SDU} alt={o.university} style={S.markSeal} />
      </div>
      <div style={S.colophonName}>
        {o.university}
        <span style={S.colophonSep}> · </span>
        {o.centre}
      </div>
      {!compact && (
        <div style={S.credits}>
          <div style={S.creditsCap}>{o.credits}</div>
          {o.people.map(([who, role]) => (
            <div key={who} style={S.creditRow}>
              <span style={S.creditName}>{who}</span>
              <span style={S.creditRole}>{role}</span>
            </div>
          ))}
        </div>
      )}
    </footer>
  );
}

const APP_TITLE = {
  tr: "SDÜ Yapay Zeka Okuryazarlığı - Kampüs İkizi Platformu",
  en: "SDÜ AI Literacy - Campus Twin Platform",
};

const APP_SUB = {
  tr: "Yapay Zeka Uygulama ve Araştırma Merkezi",
  en: "Artificial Intelligence Application and Research Center",
};

/* The tabs, in the order of t.tabs. */
const TAB_KEYS = ["publish", "news", "openings", "mail", "social", "answers", "review", "people",
                  "reports", "awards", "contests", "units", "access", "stats"];
const TAB_ICON = ["weekly", "publish", "opening", "mail", "social", "check", "flag", "person", "bell",
                  "trophy", "target", "unit", "key", "chart"];

const KIND_ICON = {
  span_select: "target", source_verify: "check", pattern_check: "brief",
  reasoned_choice: "scales", branching: "steps",
};

const REASON_TONE = {
  unknown_domain: "var(--warn)", name_implausible: "var(--accent)",
  unit_change: "var(--good)", duplicate_suspect: "var(--accent)", reported: "#7C6BA8",
  fast_finish: "var(--accent)",
};

/* The icon set.
 *
 * Colour emoji, set at a fixed size with an explicit emoji font stack so a
 * Linux desktop, a Mac and an Android phone all draw the same colour glyph.
 *
 * The badge keeps its own drawn marks as an earned crest. Everywhere else
 * (case cards, tabs, step kinds, the sign-in fields) these are what a student
 * recognises without reading. */
const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",' +
                   '"Twemoji Mozilla","EmojiOne Color",sans-serif';

const ICONS = {
  weekly: "📅", core: "📘", play: "▶️", file: "📎", flag: "🚩",
  spark: "✨", check: "✅", trophy: "🏆", scales: "⚖️", target: "🎯",
  clock: "⏱️", steps: "🧩", mail: "✉️", key: "🔑", person: "👤",
  unit: "🏛️", publish: "📣", chart: "📊", brief: "✍️", lock: "🛡️",
  lens: "🔍", bell: "🔔", inbox: "📥", compass: "🧭", social: "💬", opening: "🎉",
  // the seven areas
  verification: "🔍", privacy: "🔒", prompt_design: "✍️",
  integrity: "🔗", manipulation: "🎭", op_security: "🛡️", boundaries: "🚧",
};

function Icon({ name, size = 18, style }) {
  const glyph = ICONS[name];
  if (!glyph) return null;
  return (
    <span aria-hidden="true" style={{
      fontFamily: EMOJI_FONT,
      fontSize: size,
      lineHeight: 1,
      display: "inline-block",
      verticalAlign: "-.16em",
      flexShrink: 0,
      fontStyle: "normal",
      ...style,
    }}>{glyph}</span>
  );
}



const DIMENSIONS = [
  { dimension: "op_security", theta: -0.42, people: 1180 },
  { dimension: "manipulation", theta: -0.11, people: 1204 },
  { dimension: "privacy", theta: 0.28, people: 1310 },
  { dimension: "boundaries", theta: 0.34, people: 1152 },
  { dimension: "prompt_design", theta: 0.61, people: 1402 },
  { dimension: "verification", theta: 0.78, people: 1466 },
  { dimension: "integrity", theta: 0.95, people: 1288 },
];

/* Local reach, used when the server cannot be asked. It follows the server's
   rules: role first, then exclude beats include. */
function computeReach(audience, rules, units = UNITS) {
  const byId = Object.fromEntries(units.map((u) => [u.id, u]));
  const under = (u, ruleUnit, subtree) => {
    if (u.id === ruleUnit) return true;
    if (!subtree) return false;
    let cur = u;
    while (cur?.parent) {
      if (cur.parent === ruleUnit) return true;
      cur = byId[cur.parent];
    }
    return false;
  };
  const includes = rules.filter((r) => r.mode === "include");
  const excludes = rules.filter((r) => r.mode === "exclude");

  const hit = units.filter((u) => {
    if (!u.people) return false;
    if (excludes.some((r) => under(u, r.unit_id, r.subtree))) return false;
    if (!includes.length) return true;
    return includes.some((r) => under(u, r.unit_id, r.subtree));
  });

  // Sample split of a unit's headcount across roles, for the preview only.
  const SPLIT = { student: 0.72, academic: 0.19, admin_staff: 0.09 };
  const by_role = {};
  for (const role of audience) {
    by_role[role] = Math.round(hit.reduce((a, u) => a + u.people * SPLIT[role], 0));
  }
  return {
    by_role,
    total: Object.values(by_role).reduce((a, b) => a + b, 0),
    units: hit.sort((a, b) => b.people - a.people).slice(0, 6),
  };
}

/* -------------------------------------------------------------------------- */

/* Colours sampled from the institution's own marks.
 *
 *   #E10613  the university seal's red, sampled from the crest
 *   #C00000  the centre's red, sampled from the AIARC wordmark
 *
 * The darker red carries text, borders and filled buttons because it clears
 * 4.5:1 on both the card and the page background. The seal red is used where
 * the brighter mark belongs: the badge, small highlights, the crest itself. */
const PAPER = "var(--paper)", CARD = "var(--card)", LINE = "var(--line)";
const TEXT = "var(--text)", MUTED = "var(--muted)", ACCENT = "var(--accent)", BRAND = "var(--brand)";
/* The amber for marks and borders; words take the deeper one, which reads on the
   light page as well as the dark. */
const GOOD = "var(--good)", WARN = "var(--warn)", WARN_TEXT = "var(--warn-text)";
/* A pill's words in its own colour, the amber deepened. */
const inkOf = (tone) => (tone === WARN ? WARN_TEXT : tone);
const DISPLAY = "'Archivo', system-ui, sans-serif";
const MONO = "'IBM Plex Mono', ui-monospace, monospace";

export default function AdminPanel({ lang: hostLang, onLang, embedded }) {
  /* Language and the app chrome belong to whoever is hosting this screen.
     Standing alone it keeps its own; inside the shell the shell owns them, so
     only one language switch is on screen. */
  const [ownLang, setOwnLang] = useState(() => openingLang(null));
  const lang = hostLang ?? ownLang;
  if (!hostLang) showLang(ownLang);
  const setLang = onLang ?? ((next) => { pickLang(next); setOwnLang(next); });
  const [tab, setTab] = useState(0);
  const current = TAB_KEYS[tab];
  // A person's row in the people list opens the e-mail form addressed to them.
  const [mailTo, setMailTo] = useState(null);
  const mailPerson = (p) => {
    setMailTo({ people: [mailBrief(p)] });
    setTab(TAB_KEYS.indexOf("mail"));
  };
  const [narrow, setNarrow] = useState(false);
  const { data, offline, error, reauth, reload } = useAdminData();
  const t = L[lang];
  // Closing reports updates the count on the tab without reloading the panel.
  const [openReports, setOpenReports] = useState(null);
  useEffect(() => { setOpenReports(null); }, [data]);
  const reportCount = openReports
    ?? (offline ? SAMPLE_CASE_REPORTS.open_total : data?.reports?.open_total ?? 0);
  // The same for profile changes waiting for a decision.
  const [waitingProfiles, setWaitingProfiles] = useState(null);
  useEffect(() => { setWaitingProfiles(null); }, [data]);
  const profileCount = waitingProfiles
    ?? (offline ? SAMPLE_PEOPLE.queue.waiting : data?.people?.waiting ?? 0);

  // Live where the server answered; sample only when there is no server at
  // all. While the first answer is on its way nothing is shown, so no sample
  // figure (a count on a tab, say) flashes before the real one.
  const loading = !data && !offline;
  const or = (real, sample, empty) => real ?? (offline ? sample : empty);
  const live = {
    cases: or(data?.cases?.registered, CASES, []),
    unregistered: or(data?.cases?.unregistered, UNREGISTERED, []),
    // The same files with their titles and audiences; an older server sends
    // only the keys.
    unregisteredCases: data?.cases?.unregistered_cases
      ?? (offline ? UNREGISTERED_CASES : null),
    // Not every administrator may read these lists; null means "not shown".
    drafts: offline ? SAMPLE_DRAFTS : data?.drafts ?? null,
    review: or(data?.review, REVIEW, []),
    units: or(data?.units, UNITS, []),
    domains: or(data?.domains, DOMAINS, []),
    // The picture each case is shown with, by key.
    images: data?.cases?.images ?? {},
    participation: or(data?.part?.units, PARTICIPATION, []),
    below: or(data?.part?.below_threshold, BELOW_THRESHOLD, 0),
    dimensions: or(data?.dims, DIMENSIONS, []),
    // What this administrator may do; a server too old to say is read as no.
    who: offline ? { can_write: true, can_suspend: true, can_manage_access: true,
                     can_manage_people: true, can_send_mail: true, can_see_sign_ins: true,
                     person_id: 0 }
                 : data?.whoami ?? { can_write: false, can_suspend: false,
                                     can_manage_access: false, can_manage_people: false,
                                     can_send_mail: false },
    peopleQueue: offline ? SAMPLE_PEOPLE.queue : data?.people ?? { items: [], waiting: 0 },
  };

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 900px)");
    const on = (e) => setNarrow(e.matches);
    setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  return (
    <div lang={lang} style={S.root}>
      <style>{CSS}</style>
      {/* Standing alone, this screen shows whose it is; inside the shell the
          shell does. */}
      {!embedded && (
        <div style={S.brandBar}>
          <img src={LOGO_AIARC} alt="SDÜ AIARC" style={S.brandWide} />
          <div style={S.brandText}>
            <div style={S.brandTitle}>{APP_TITLE[lang] ?? APP_TITLE.tr}</div>
            <div style={S.brandSub}>{APP_SUB[lang] ?? APP_SUB.tr}</div>
          </div>
          <img src={LOGO_SDU} alt={(ORG[lang] ?? ORG.tr).university} style={S.brandSeal} />
        </div>
      )}

      <header style={S.header}>
        <div>
          {!embedded && <div style={S.eyebrow}>{t.eyebrow}</div>}
          <h1 style={S.h1}>{t.app}</h1>
        </div>
        {!embedded && (
          <div style={S.seg}>
            {["tr", "en"].map((l) => (
              <button key={l} onClick={() => setLang(l)}
                style={{ ...S.segBtn, ...(lang === l ? S.segOn : null) }}>{l.toUpperCase()}</button>
            ))}
          </div>
        )}
      </header>

      {reauth ? (
        <main style={S.main}><Reauth t={t} onDone={reload} /></main>
      ) : (<>
      <nav style={S.tabs} className="adm-tabs">
        {t.tabs.map((name, i) => (
          <button key={name} onClick={() => setTab(i)}
            style={{ ...S.tab, ...(tab === i ? S.tabOn : null) }}>
            <Icon name={TAB_ICON[i]} size={16} />
            {name}
            {TAB_KEYS[i] === "review" && live.review.length > 0 && (
              <span style={S.badge}>{live.review.length}</span>
            )}
            {TAB_KEYS[i] === "people" && profileCount > 0 && (
              <span style={S.badge} data-badge="people">{profileCount}</span>
            )}
            {TAB_KEYS[i] === "reports" && reportCount > 0 && (
              <span style={S.badge} data-badge="reports">{reportCount}</span>
            )}
          </button>
        ))}
      </nav>

      {offline && <div style={S.offline}>{t.offline}</div>}
      {error && <div style={S.errline}>{error}</div>}

      <main style={S.main}>
        {loading && !error && <p style={S.hint} data-loading="panel">{t.loading}</p>}
        {!loading && (<>
        {current === "publish" && (
          <div style={S.stack}>
            <Publish t={t} lang={lang} narrow={narrow} live={live}
              offline={offline} reload={reload} />
            <div style={{ ...S.split, gridTemplateColumns: narrow ? "1fr" : "1fr 1fr" }}>
              <DraftsQueue t={t} lang={lang} live={live} offline={offline} reload={reload} />
              <ImportBox t={t} offline={offline} reload={reload} />
            </div>
            {live.who.can_write && (
              <BulkPictures t={t} live={live} offline={offline} reload={reload} />
            )}
          </div>
        )}
        {current === "news" && (
          <Announcements t={t} lang={lang} narrow={narrow} live={live} offline={offline} />
        )}
        {current === "openings" && (
          <OpeningsTab t={t} lang={lang} narrow={narrow} live={live} offline={offline} />
        )}
        {current === "mail" && (
          <MailTab t={t} lang={lang} narrow={narrow} live={live} offline={offline}
            preset={mailTo} onPreset={() => setMailTo(null)} />
        )}
        {current === "social" && (
          <SocialMedia t={t} lang={lang} narrow={narrow} live={live} offline={offline} />
        )}
        {current === "answers" && <Answers t={t} narrow={narrow} offline={offline} />}
        {current === "review" && (
          <Review t={t} lang={lang} live={live} offline={offline} reload={reload} />
        )}
        {current === "people" && <People t={t} lang={lang} live={live} offline={offline}
                                         onCount={setWaitingProfiles} onMail={mailPerson} />}
        {current === "reports" && (
          <CaseReports t={t} lang={lang} offline={offline} onCount={setOpenReports} />
        )}
        {current === "awards" && (
          <Awards t={t} lang={lang} narrow={narrow} live={live} offline={offline} />
        )}
        {current === "contests" && (
          <Contests t={t} lang={lang} narrow={narrow} live={live} offline={offline} />
        )}
        {current === "units" && <Units t={t} lang={lang} live={live} offline={offline} reload={reload}
                                       canWrite={live.who.can_write} />}
        {current === "access" && (
          <div style={S.stack}>
            <StaffCard t={t} lang={lang} offline={offline} />
            <Access t={t} live={live} offline={offline} reload={reload} />
            <VisitorsCard t={t} offline={offline} canWrite={live.who.can_write} />
            <LimitsCard t={t} offline={offline} />
            <CodeLimitCard t={t} offline={offline} />
            {(offline || live.who.can_see_sign_ins) && (
              <SignInLogCard t={t} lang={lang} offline={offline} />
            )}
            {(offline || live.who.can_see_visits) && (
              <VisitLogCard t={t} lang={lang} offline={offline} />
            )}
            <NumberSettingCard t={t} offline={offline} setting={FAST_LIMIT} />
          </div>
        )}
        {current === "stats" && (
          <div style={S.stack}>
            {(offline || live.who.can_see_solves) && (
              <SolveLogCard t={t} lang={lang} offline={offline} />
            )}
            <Reports t={t} lang={lang} live={live} offline={offline} />
          </div>
        )}
        </>)}
      </main>
      </>)}

      {offline && <p style={S.demo}>{t.demo}</p>}

      {!embedded && <Colophon lang={lang} />}
    </div>
  );
}

/* A session older than the panel accepts: a new code goes to the person's
   own address, which the server reads, and the panel opens again. The rest
   of the platform stays open meanwhile. */
function Reauth({ t, onDone }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const send = async () => {
    setBusy(true); setNote(null);
    try {
      const r = await admin.reauthCode();
      setSent(true); setCode("");
      setNote(r?.request ? t.reauthSentId.replace("{id}", r.request) : t.reauthSent);
    }
    catch (e) { setNote(e.message); }
    finally { setBusy(false); }
  };
  const check = async () => {
    setBusy(true); setNote(null);
    try { await admin.reauthVerify(code); await onDone(); }
    catch (e) { setNote(e.message); setBusy(false); }
  };
  return (
    <section style={{ ...S.card, maxWidth: 560 }} data-panel="reauth">
      <div style={S.cardHead}>{t.reauthHead}</div>
      <p style={S.hint}>{t.reauthWhat}</p>
      {!sent ? (
        <div style={S.actions}>
          <button type="button" onClick={send} disabled={busy} style={S.smallPrimary}
            data-action="reauth-send">{busy ? "…" : t.reauthSend}</button>
        </div>
      ) : (
        <form data-form="reauth"
          onSubmit={(e) => { e.preventDefault(); if (!busy && code.length === 6) check(); }}>
          <label style={S.formField}>
            <span style={S.fieldCap}>{t.reauthCode}</span>
            <input value={code} inputMode="numeric" autoComplete="one-time-code" enterKeyHint="go"
              onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
              style={{ ...S.formInput, maxWidth: 220, fontFamily: MONO, letterSpacing: ".3em" }}
              data-field="reauth-code" />
          </label>
          <div style={{ ...S.actions, marginTop: 10 }}>
            <button type="submit" disabled={busy || code.length !== 6} data-action="reauth-verify"
              style={{ ...S.smallPrimary, ...(busy || code.length !== 6 ? S.disabled : null) }}>
              {busy ? "…" : t.reauthVerify}</button>
            <button type="button" onClick={send} disabled={busy} style={S.smallGhost}
              data-action="reauth-again">{t.reauthAgain}</button>
          </div>
        </form>
      )}
      {note && <p style={S.hint} role="status" data-reauth-note>{note}</p>}
    </section>
  );
}

/* -------------------------------- contests -------------------------------- */

/* Contests: made here, played on the Yarışma screen. A contest's tries are kept
   apart from the platform's, so nothing here moves the twin. */
const CL = {
  tr: {
    intro: "Yarışmalar belirli bir süre açık kalır. Seçtiğin vakalar, seçtiğin birimlere ve"
      + " kişilere açılır. Birim yarışmasında aynı birimdeki kişiler bir sahneyi birlikte"
      + " ilerletir, bireysel yarışmada herkes kendi sahnesini ilerletir. Yarışmadaki cevaplar"
      + " dijital ikizi, platform puanını ve sıralamayı etkilemez.",
    list: "Yarışmalar", none: "Henüz yarışma yok.", add: "Yeni yarışma", edit: "Yarışmayı düzenle",
    new: "Yeni yarışma", results: "Sonuçlar", open: "Aç", close: "Kapat",
    phase: { draft: "Taslak", cancelled: "İptal edildi", upcoming: "Başlamadı", open: "Sürüyor",
             ended: "Bitti" },
    title: "Başlık", titleEn: "Başlık (İngilizce, isteğe bağlı)",
    story: "Yarışmanın hikâyesi", storyEn: "Hikâye (İngilizce, isteğe bağlı)",
    storyUse: "Sahnenin hazır metnini kullan",
    scene: "Sahne", preview: "Önizleme: sahne %{p}",
    scenes: { rose: "Gül bahçesini yaşatın", sky: "Kampüsün karbonunu azaltın",
              lake: "Göldeki canlıları besleyin", summit: "Davraz'ın zirvesine tırmanın",
              lavender: "Lavanta tarlasında arıları besleyin",
              forest: "Gölcük'e bakan yamaca orman dikin",
              plain: "Sade: Sahne yok, hareketsiz bir ilerleme halkası" },
    plainHint: "Sade yarışmada hiçbir şey hareket etmez. Halka hedefe doğru dolar, yarışmanın"
      + " rozeti varsa halkanın ortasında rozetin resmi durur.",
    wordsHead: "Yarışmanın mesajları",
    wordsHint: "Boş bıraktığın her kutu için sahnenin kendi metni gösterilir. Her denemeden sonraki"
      + " kısa satırlar her zaman sahneden gelir.",
    win: "Hedefe ulaşılınca", lose: "Hedefe ulaşılamazsa", lesson: "Yarışmanın mesajı",
    lessonHint: "Kişinin ilk çözümünden sonra ve yarışma bittiğinde gösterilir.",
    wordsEn: "İngilizce mesajlar (isteğe bağlı)",
    winEn: "Hedefe ulaşılınca (İngilizce)", loseEn: "Hedefe ulaşılamazsa (İngilizce)",
    lessonEn: "Yarışmanın mesajı (İngilizce)",
    seen: "Kişilerin göreceği", afterSolve: "Çözümden sonra", afterMiss: "Çözülemeyince",
    noLesson: "Sade yarışmanın kendi mesajı yoktur. İstersen yukarıdaki kutuya yazabilirsin.",
    mode: "Yarışma türü", team: "Birim yarışması", solo: "Bireysel yarışma",
    depth: "Takım", depth2: "Fakülte, yüksekokul ya da daire başkanlığı", depth3: "Bölüm",
    starts: "Başlangıç", ends: "Bitiş",
    roles: "Kimlere açık", role: { student: "Öğrenciler", academic: "Akademisyenler",
                                   admin_staff: "İdari personel" },
    units: "Birimler", unitsHint: "Hiç birim seçmezsen yarışma bütün birimlere açılır. Bir"
      + " birimi seçmek, altındaki bölümleri de kapsar.",
    unitFind: "Birim ara", cases: "Vakalar", caseFind: "Vaka ara",
    casesHint: "Ana akışta henüz açılmamış (zamanlanmış) vakalar yarışma için en uygunudur."
      + " Yayındaki bir vakayı seçersen kişiler onu ana akışta da çözebilir.",
    status: { live: "Yayında", scheduled: "Zamanlandı", archived: "Arşivde" },
    chosen: "{n} vaka seçildi", casesN: "{n} vaka",
    tries: "Vaka başına deneme hakkı", points: "Vakanın puanı (ilk denemede tam çözüm)",
    cut: "Sonraki her denemede düşüş (%)", goal: "Sahnenin tamamlanması için gereken çözüm (%)",
    goalHint: "Birimdeki herkes bütün vakaları çözerse %100 olur. %50, olası çözümlerin yarısı"
      + " demektir.",
    minTeam: "En küçük takım büyüklüğü",
    minTeamHint: "Küçük bir birim, bu sayıda kişisi varmış gibi hesaplanır. Böylece iki kişilik"
      + " bir birim, kalabalık bir fakülteyle aynı hedefi tek başına bitiremez.",
    popup: "Girişte açılış penceresiyle duyur",
    badge: "Bu yarışmanın kendi rozeti olsun", badgeName: "Rozetin adı",
    badgeNameEn: "Rozetin adı (İngilizce, isteğe bağlı)", badgeWhat: "Rozetin açıklaması",
    badgeWhatEn: "Açıklama (İngilizce, isteğe bağlı)", badgeGroup: "Rozetin grubu",
    groups: { marks: "Nadir işaret", super: "Süper Madalya", mega: "Mega Madalya",
              ultra: "Ultra Madalya" },
    awardTo: "Rozeti kimler kazanır",
    award: { complete: "Bütün vakaları çözen herkes", top: "Puan sıralamasında ilk N kişi",
             team_goal: "Sahnesini tamamlayan birimlerde vaka çözen herkes",
             top_team: "Bitişte en önde olan birimde vaka çözen herkes" },
    topN: "N", picAfter: "Rozetin resmini yarışmayı kaydettikten sonra ekleyebilirsin.",
    reach: "Bu ayarlarla yarışma şu an {n} kişiye açık.",
    save: "Kaydet", saved: "Kaydedildi.", publish: "Yayımla", published: "Yayımlandı.",
    toDraft: "Taslağa al", cancel: "Yarışmayı iptal et", cancelAsk: "Yarışma iptal edilsin mi?"
      + " Herkesin ekranından kalkar ve geri açılamaz.", yes: "Evet, iptal et", no: "Vazgeç",
    remove: "Taslağı sil", settle: "Rozetleri şimdi ver",
    locked: "Bu yarışmada denemeler başladı. Kuralları değişmez. Metinlerini, rozetini,"
      + " bitişini, deneme hakkını (artırarak) ve açılış penceresini değiştirebilirsin.",
    players: "Katılan", triesN: "Deneme", solves: "Çözüm", reachN: "Ulaştığı kişi",
    caseCol: "Vaka", meanCol: "Ortalama başarı", teamCol: "Birim", sizeCol: "Kişi",
    progressCol: "İlerleme", personCol: "Kişi", pointsCol: "Puan", solvedCol: "Çözülen",
    settled: "Rozetler verildi: {date}.", notReady: "Kaydetmeden önce başlık, hikâye, en az bir"
      + " vaka ve bir kişi grubu seçmelisin.", offline: "Sunucu olmadan kaydedilmez.",
  },
  en: {
    intro: "Contests stay open for a while. The cases you choose open to the units and people you"
      + " choose. In a unit contest the people of a unit move one scene together, in an"
      + " individual contest everyone moves their own. Answers in a contest do not change the"
      + " digital twin, the platform's points or the ranking.",
    list: "Contests", none: "No contest yet.", add: "New contest", edit: "Edit the contest",
    new: "New contest", results: "Results", open: "Open", close: "Close",
    phase: { draft: "Draft", cancelled: "Canceled", upcoming: "Not started", open: "Running",
             ended: "Over" },
    title: "Title", titleEn: "Title (English, optional)",
    story: "The contest's story", storyEn: "Story (English, optional)",
    storyUse: "Use the scene's own text",
    scene: "Scene", preview: "Preview: scene at {p}%",
    scenes: { rose: "Keep the rose garden alive", sky: "Cut the campus's carbon",
              lake: "Feed the life in the lake", summit: "Climb to the top of Davraz",
              lavender: "Feed the bees in the lavender field",
              forest: "Plant a forest on the slope above Gölcük",
              plain: "Plain: No scene, a still progress ring" },
    plainHint: "Nothing moves in a plain contest. The ring fills toward the goal, and the"
      + " contest's badge, if it has one, sits in its middle.",
    wordsHead: "The contest's messages",
    wordsHint: "For every box left empty the scene's own text is shown. The short lines after each"
      + " try always come from the scene.",
    win: "When the goal is reached", lose: "When the goal is not reached",
    lesson: "The contest's message",
    lessonHint: "Shown after a person's first solve and when the contest ends.",
    wordsEn: "Messages in English (optional)",
    winEn: "When the goal is reached (English)", loseEn: "When the goal is not reached (English)",
    lessonEn: "The contest's message (English)",
    seen: "What people will see", afterSolve: "After a solve", afterMiss: "After a miss",
    noLesson: "A plain contest has no message of its own. You can write one in the box above.",
    mode: "Kind of contest", team: "Unit contest", solo: "Individual contest",
    depth: "Team", depth2: "Faculty, school or directorate", depth3: "Department",
    starts: "Starts", ends: "Ends",
    roles: "Open to", role: { student: "Students", academic: "Academics",
                              admin_staff: "Administrative staff" },
    units: "Units", unitsHint: "With no unit chosen the contest opens to every unit. A unit"
      + " chosen takes in the departments under it.",
    unitFind: "Find a unit", cases: "Cases", caseFind: "Find a case",
    casesHint: "Cases the platform has not opened yet (scheduled) suit a contest best. A live"
      + " case can also be solved on the platform itself.",
    status: { live: "Live", scheduled: "Scheduled", archived: "Archived" },
    chosen: "{n} cases chosen", casesN: "{n} cases",
    tries: "Tries per case", points: "A case's points (full solve at the first try)",
    cut: "Less for each later try (%)", goal: "Solves a scene needs to be complete (%)",
    goalHint: "100% is everyone in the unit solving every case. 50% is half of the solves"
      + " possible.",
    minTeam: "Smallest team size",
    minTeamHint: "A small unit is counted as if it had this many people, so a unit of two cannot"
      + " finish on its own a goal meant for a large faculty.",
    popup: "Announce it with a window at sign-in",
    badge: "Give this contest a badge of its own", badgeName: "The badge's name",
    badgeNameEn: "The badge's name (English, optional)", badgeWhat: "What the badge is for",
    badgeWhatEn: "Description (English, optional)", badgeGroup: "The badge's group",
    groups: { marks: "Rare mark", super: "Super Medal", mega: "Mega Medal", ultra: "Ultra Medal" },
    awardTo: "Who earns the badge",
    award: { complete: "Everyone who solves every case", top: "The first N people by points",
             team_goal: "Everyone who solves a case for a unit whose scene is complete",
             top_team: "Everyone who solves a case for the unit ahead at the end" },
    topN: "N", picAfter: "The badge's picture can be added once the contest is saved.",
    reach: "With these settings the contest is open to {n} people now.",
    save: "Save", saved: "Saved.", publish: "Publish", published: "Published.",
    toDraft: "Back to draft", cancel: "Cancel the contest", cancelAsk: "Cancel the contest? It"
      + " leaves everyone's screen and cannot be opened again.", yes: "Yes, cancel it",
    no: "Keep it", remove: "Remove the draft", settle: "Give the badges now",
    locked: "Tries have begun in this contest, so its rules stay as they are. Its texts, its"
      + " badge, its end, its tries (upwards) and its greeting window can still change.",
    players: "Taking part", triesN: "Tries", solves: "Solves", reachN: "Open to",
    caseCol: "Case", meanCol: "Mean score", teamCol: "Unit", sizeCol: "People",
    progressCol: "Progress", personCol: "Person", pointsCol: "Points", solvedCol: "Solved",
    settled: "Badges given: {date}.", notReady: "Before saving, give a title, a story, at least"
      + " one case and one group of people.", offline: "Nothing is saved without a server.",
  },
};

const contestApi = {
  list: () => call("/admin/contests"),
  get: (id) => call(`/admin/contests/${id}`),
  add: (body) => call("/admin/contests", { method: "POST", body }),
  edit: (id, body) => call(`/admin/contests/${id}`, { method: "PUT", body }),
  state: (id, state) => call(`/admin/contests/${id}/state`, { method: "POST", body: { state } }),
  settle: (id) => call(`/admin/contests/${id}/settle`, { method: "POST" }),
  remove: (id) => call(`/admin/contests/${id}`, { method: "DELETE" }),
  reach: (body) => call("/admin/contests/reach", { method: "POST", body }),
};

/* A moment as the browser's date and time field shows it, in local time. */
function contestLocalInput(iso) {
  const d = iso ? new Date(iso) : new Date();
  if (Number.isNaN(d.getTime())) return "";
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

function contestForm(lang, from) {
  const later = (days) => new Date(Date.now() + days * 86400000).toISOString();
  const words = (SCENE_TEXT[lang] ?? SCENE_TEXT.tr).rose;
  if (!from) {
    return {
      id: null, title_tr: "", title_en: "", story_tr: words.story, story_en: "",
      scene: "rose", mode: "team", starts_at: contestLocalInput(later(1)), ends_at: contestLocalInput(later(15)),
      roles: ["student", "academic", "admin_staff"], unit_ids: [], team_depth: 2, tries: 3,
      points: 100, retry_cut: 25, goal: 50, min_team: 5, popup: true, case_ids: [],
      award_to: "team_goal", award_top: 10, badgeOn: true,
      badge: { name_tr: "", name_en: "", what_tr: "", what_en: "", category: "super" },
      win_tr: "", win_en: "", lose_tr: "", lose_en: "", lesson_tr: "", lesson_en: "",
    };
  }
  return {
    id: from.id, title_tr: from.title_tr, title_en: from.title_en ?? "",
    story_tr: from.story_tr, story_en: from.story_en ?? "", scene: from.scene, mode: from.mode,
    starts_at: contestLocalInput(from.starts_at), ends_at: contestLocalInput(from.ends_at),
    roles: from.roles, unit_ids: from.unit_ids, team_depth: from.team_depth, tries: from.tries,
    points: from.points, retry_cut: Math.round(from.retry_cut * 100),
    goal: Math.round(from.goal * 100), min_team: from.min_team, popup: from.popup,
    case_ids: from.cases.map((c) => c.id), award_to: from.award_to, award_top: from.award_top,
    badgeOn: Boolean(from.award),
    badge: from.award ? { name_tr: from.award.name_tr, name_en: from.award.name_en ?? "",
                          what_tr: from.award.what_tr, what_en: from.award.what_en ?? "",
                          category: from.award.category }
      : { name_tr: "", name_en: "", what_tr: "", what_en: "", category: "super" },
    win_tr: from.win_tr ?? "", win_en: from.win_en ?? "", lose_tr: from.lose_tr ?? "",
    lose_en: from.lose_en ?? "", lesson_tr: from.lesson_tr ?? "", lesson_en: from.lesson_en ?? "",
  };
}

function contestBody(f) {
  const opt = (s) => (s && s.trim() ? s.trim() : null);
  return {
    title_tr: f.title_tr.trim(), title_en: opt(f.title_en), story_tr: f.story_tr.trim(),
    story_en: opt(f.story_en), scene: f.scene, mode: f.mode,
    starts_at: new Date(f.starts_at).toISOString(), ends_at: new Date(f.ends_at).toISOString(),
    roles: f.roles, unit_ids: f.unit_ids, team_depth: Number(f.team_depth),
    tries: Number(f.tries), points: Number(f.points), retry_cut: Number(f.retry_cut) / 100,
    goal: Number(f.goal) / 100, min_team: Number(f.min_team), popup: f.popup,
    case_ids: f.case_ids, award_to: f.award_to, award_top: Number(f.award_top),
    badge: f.badgeOn ? { name_tr: f.badge.name_tr.trim(), name_en: opt(f.badge.name_en),
                         what_tr: f.badge.what_tr.trim(), what_en: opt(f.badge.what_en),
                         category: f.badge.category } : null,
    win_tr: opt(f.win_tr), win_en: opt(f.win_en), lose_tr: opt(f.lose_tr),
    lose_en: opt(f.lose_en), lesson_tr: opt(f.lesson_tr), lesson_en: opt(f.lesson_en),
  };
}

function Contests({ t, lang, narrow, live, offline }) {
  const c = CL[lang] ?? CL.tr;
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);           // the contest being written
  const [view, setView] = useState(null);           // the saved contest, as the server has it
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [error, setError] = useState(null);
  const [asking, setAsking] = useState(false);
  const [reach, setReach] = useState(null);
  const [preview, setPreview] = useState(60);
  const [unitFind, setUnitFind] = useState("");
  const [caseFind, setCaseFind] = useState("");

  const load = React.useCallback(async () => {
    if (offline) { setData({ contests: [], can_write: true }); return; }
    try { setData(await contestApi.list()); } catch (e) { setError(e.message); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);
  const canWrite = data?.can_write ?? live.who.can_write;

  const openOne = async (id) => {
    setError(null); setFlash(null);
    try {
      const v = await contestApi.get(id);
      setView(v); setForm(contestForm(lang, v)); window.scrollTo(0, 0);
    } catch (e) { setError(e.message); }
  };
  const startNew = () => { setView(null); setForm(contestForm(lang, null)); setFlash(null);
                           setError(null); };
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setFlash(null); };
  const setBadge = (patch) => set({ badge: { ...form.badge, ...patch } });

  /* How many people the settings being written reach, asked again as they change. */
  const reachKey = form ? `${form.mode}|${form.roles.join(",")}|${form.unit_ids.join(",")}` : "";
  useEffect(() => {
    if (!form || offline) return undefined;
    const id = setTimeout(() => {
      contestApi.reach({ roles: form.roles, unit_ids: form.unit_ids, mode: form.mode })
        .then((r) => setReach(r.reach)).catch(() => setReach(null));
    }, 350);
    return () => clearTimeout(id);
  }, [reachKey]);

  const ready = form && form.title_tr.trim().length >= 3 && form.story_tr.trim().length >= 10
    && form.case_ids.length > 0 && form.roles.length > 0
    && (!form.badgeOn || (form.badge.name_tr.trim().length >= 2
                          && form.badge.what_tr.trim().length >= 5));

  const save = async () => {
    if (offline) { setFlash({ ok: false, text: c.offline }); return; }
    if (!ready) { setFlash({ ok: false, text: c.notReady }); return; }
    setBusy(true); setError(null); setFlash(null);
    try {
      const body = contestBody(form);
      const out = form.id ? await contestApi.edit(form.id, body) : await contestApi.add(body);
      setView(out); setForm(contestForm(lang, out));
      setFlash({ ok: true, text: c.saved });
      load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const changeState = async (state) => {
    if (offline || !form?.id) return;
    setBusy(true); setError(null); setFlash(null); setAsking(false);
    try {
      const out = await contestApi.state(form.id, state);
      setView(out); setForm(contestForm(lang, out));
      setFlash({ ok: true, text: state === "published" ? c.published : c.saved });
      load();
    } catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const settle = async () => {
    setBusy(true); setError(null);
    try { const out = await contestApi.settle(form.id); setView(out); load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };
  const remove = async () => {
    setBusy(true); setError(null);
    try { await contestApi.remove(form.id); setForm(null); setView(null); load(); }
    catch (e) { setError(e.message); } finally { setBusy(false); }
  };

  const units = (live.units ?? []).filter((u) => u.depth > 0)
    .filter((u) => !unitFind.trim()
      || u.name.toLocaleLowerCase("tr").includes(unitFind.trim().toLocaleLowerCase("tr")));
  const cases = (live.cases ?? []).filter((x) => !caseFind.trim()
    || `${x.key} ${x.title}`.toLocaleLowerCase("tr").includes(caseFind.trim().toLocaleLowerCase("tr")));
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const locked = Boolean(view?.locked);
  const awardChoices = form?.mode === "solo" ? ["complete", "top"]
    : ["team_goal", "top_team", "complete", "top"];

  return (
    <div style={S.stack} data-panel="contests">
      <section style={S.card}><p style={{ ...S.note, margin: 0 }}>{c.intro}</p></section>
      <style>{SCENE_CSS}</style>

      <section style={S.card} data-panel="contest-list">
        <div style={{ ...S.cardHead, display: "flex", justifyContent: "space-between", gap: 8 }}>
          <span>{c.list}</span>
          {canWrite && (
            <button type="button" style={S.smallGhost} onClick={startNew} data-action="contest-new">
              {c.add}</button>
          )}
        </div>
        {!data?.contests?.length && <p style={S.hint}>{c.none}</p>}
        {(data?.contests ?? []).map((x) => (
          <div key={x.id} style={CA.row} data-contest-row={x.id} data-phase={x.phase}>
            <div style={{ width: 88, flexShrink: 0 }}>
              <ContestScene scene={x.scene} progress={0.7} pulse={1} id={`al${x.id}`} />
            </div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 600 }}>{x.title}</div>
              <div style={S.hint}>
                {c.phase[x.phase]} · {x.mode === "team" ? c.team : c.solo} · {c.casesN.replace("{n}", x.cases)}
                {" · "}{c.players}: {x.players} · {c.solves}: {x.solves}
              </div>
            </div>
            <button type="button" style={S.smallGhost} onClick={() => openOne(x.id)}
              data-action="contest-open">{c.open}</button>
          </div>
        ))}
      </section>

      {error && <div style={S.errline} role="alert">{error}</div>}
      {flash && <div style={flash.ok ? CA.ok : S.errline} role="status">{flash.text}</div>}

      {form && (
        <div style={{ ...S.split, gridTemplateColumns: narrow ? "1fr" : "minmax(0, 3fr) minmax(0, 2fr)" }}>
          <section style={S.card} data-panel="contest-form">
            <div style={S.cardHead}>{form.id ? c.edit : c.new}</div>
            {locked && <p style={S.note}>{c.locked}</p>}
            <label style={S.newsField}><span style={S.fieldCap}>{c.title}</span>
              <input value={form.title_tr} maxLength={80} data-field="contest-title"
                onChange={(e) => set({ title_tr: e.target.value })}
                style={{ ...S.input, width: "100%" }} /></label>
            <label style={S.newsField}><span style={S.fieldCap}>{c.titleEn}</span>
              <input value={form.title_en} maxLength={80}
                onChange={(e) => set({ title_en: e.target.value })}
                style={{ ...S.input, width: "100%" }} /></label>

            <label style={S.newsField}><span style={S.fieldCap}>{c.scene}</span>
              <select value={form.scene} data-field="contest-scene" style={{ ...S.select, marginTop: 0 }}
                onChange={(e) => set({ scene: e.target.value })}>
                {SCENE_KEYS.map((k) => <option key={k} value={k}>{c.scenes[k]}</option>)}
              </select></label>
            {form.scene === "plain" && <p style={{ ...S.hint, marginTop: 0 }}>{c.plainHint}</p>}
            <label style={S.newsField}><span style={S.fieldCap}>{c.story}</span>
              <textarea value={form.story_tr} rows={3} maxLength={600} data-field="contest-story"
                onChange={(e) => set({ story_tr: e.target.value })}
                style={{ ...S.textarea, minHeight: 72 }} /></label>
            <div style={S.actions}>
              <button type="button" style={S.smallGhost} data-action="contest-story"
                onClick={() => set({ story_tr: SCENE_TEXT.tr[form.scene].story,
                                     story_en: SCENE_TEXT.en[form.scene].story })}>
                {c.storyUse}</button>
            </div>
            <label style={S.newsField}><span style={S.fieldCap}>{c.storyEn}</span>
              <textarea value={form.story_en} rows={2} maxLength={600}
                onChange={(e) => set({ story_en: e.target.value })}
                style={{ ...S.textarea, minHeight: 56 }} /></label>

            <div style={CA.wordsBox} data-panel="contest-words">
              <div style={{ ...S.fieldCap, fontWeight: 700 }}>{c.wordsHead}</div>
              <p style={{ ...S.hint, marginTop: 2 }}>{c.wordsHint}</p>
              {[["win", 400, 2], ["lose", 400, 2], ["lesson", 600, 3]].map(([k, most, rows]) => (
                <label key={k} style={S.newsField}><span style={S.fieldCap}>{c[k]}</span>
                  <textarea value={form[`${k}_tr`]} rows={rows} maxLength={most}
                    data-field={`contest-${k}`}
                    placeholder={(k === "lesson" ? lessonOf(form.scene, "tr")
                      : closingWords(form.scene, k, "tr").body) ?? ""}
                    onChange={(e) => set({ [`${k}_tr`]: e.target.value })}
                    style={{ ...S.textarea, minHeight: rows * 26 }} />
                  {k === "lesson" && <span style={S.hint}>{c.lessonHint}</span>}
                </label>
              ))}
              <details style={{ marginTop: 6 }}>
                <summary style={{ ...S.hint, cursor: "pointer" }}>{c.wordsEn}</summary>
                {[["win", 400, 2], ["lose", 400, 2], ["lesson", 600, 3]].map(([k, most, rows]) => (
                  <label key={k} style={S.newsField}><span style={S.fieldCap}>{c[`${k}En`]}</span>
                    <textarea value={form[`${k}_en`]} rows={rows} maxLength={most}
                      placeholder={(k === "lesson" ? lessonOf(form.scene, "en")
                        : closingWords(form.scene, k, "en").body) ?? ""}
                      onChange={(e) => set({ [`${k}_en`]: e.target.value })}
                      style={{ ...S.textarea, minHeight: rows * 26 }} />
                  </label>
                ))}
              </details>
            </div>

            <div style={S.newsField}><span style={S.fieldCap}>{c.mode}</span>
              <div style={CA.choices}>
                {["team", "solo"].map((m) => (
                  <label key={m} style={CA.choice}>
                    <input type="radio" name="contest-mode" checked={form.mode === m}
                      disabled={locked} data-field={`contest-mode-${m}`}
                      onChange={() => set({ mode: m, award_to: m === "solo" ? "complete" : "team_goal" })} />
                    {m === "team" ? c.team : c.solo}
                  </label>
                ))}
              </div>
            </div>
            {form.mode === "team" && (
              <label style={S.newsField}><span style={S.fieldCap}>{c.depth}</span>
                <select value={form.team_depth} disabled={locked} style={{ ...S.select, marginTop: 0 }}
                  onChange={(e) => set({ team_depth: Number(e.target.value) })}>
                  <option value={2}>{c.depth2}</option><option value={3}>{c.depth3}</option>
                </select></label>
            )}
            <div style={S.newsDates}>
              <label style={S.newsField}><span style={S.fieldCap}>{c.starts}</span>
                <input type="datetime-local" value={form.starts_at} disabled={locked}
                  data-field="contest-starts" onChange={(e) => set({ starts_at: e.target.value })}
                  style={{ ...S.input, width: "100%", minWidth: 0 }} /></label>
              <label style={S.newsField}><span style={S.fieldCap}>{c.ends}</span>
                <input type="datetime-local" value={form.ends_at} data-field="contest-ends"
                  onChange={(e) => set({ ends_at: e.target.value })}
                  style={{ ...S.input, width: "100%", minWidth: 0 }} /></label>
            </div>

            <div style={S.newsField}><span style={S.fieldCap}>{c.roles}</span>
              <div style={CA.choices}>
                {["student", "academic", "admin_staff"].map((r) => (
                  <label key={r} style={CA.choice}>
                    <input type="checkbox" checked={form.roles.includes(r)} disabled={locked}
                      data-field={`contest-role-${r}`}
                      onChange={() => set({ roles: toggle(form.roles, r) })} />{c.role[r]}
                  </label>
                ))}
              </div>
            </div>

            <div style={S.newsField}><span style={S.fieldCap}>{c.units}</span>
              <p style={{ ...S.hint, marginTop: 0 }}>{c.unitsHint}</p>
              <input value={unitFind} onChange={(e) => setUnitFind(e.target.value)}
                placeholder={c.unitFind} style={{ ...S.input, width: "100%" }} />
              <div style={CA.pickList} data-list="contest-units">
                {units.map((u) => (
                  <label key={u.id} style={{ ...CA.pick, paddingLeft: 6 + (u.depth - 1) * 16 }}>
                    <input type="checkbox" checked={form.unit_ids.includes(u.id)} disabled={locked}
                      onChange={() => set({ unit_ids: toggle(form.unit_ids, u.id) })} />
                    {u.name}
                  </label>
                ))}
              </div>
            </div>

            <div style={S.newsField}><span style={S.fieldCap}>{c.cases}</span>
              <p style={{ ...S.hint, marginTop: 0 }}>{c.casesHint}</p>
              <input value={caseFind} onChange={(e) => setCaseFind(e.target.value)}
                placeholder={c.caseFind} style={{ ...S.input, width: "100%" }} />
              <div style={CA.pickList} data-list="contest-cases">
                {cases.map((x) => (
                  <label key={x.key} style={CA.pick}>
                    <input type="checkbox" checked={form.case_ids.includes(x.id)} disabled={locked}
                      data-case={x.key}
                      onChange={() => set({ case_ids: toggle(form.case_ids, x.id) })} />
                    <span style={{ minWidth: 0, flex: 1 }}>{x.title}</span>
                    <span style={{ ...CA.status, ...(x.status === "live" ? CA.statusLive : null) }}>
                      {c.status[x.status] ?? x.status}</span>
                  </label>
                ))}
              </div>
              <p style={S.hint}>{c.chosen.replace("{n}", form.case_ids.length)}</p>
            </div>

            <div style={CA.numbers}>
              {[["tries", 1, 10], ["points", 10, 1000], ["retry_cut", 0, 90]].map(([k, lo, hi]) => (
                <label key={k} style={S.newsField}>
                  <span style={S.fieldCap}>{c[k === "retry_cut" ? "cut" : k]}</span>
                  <input type="number" min={lo} max={hi} value={form[k]} data-field={`contest-${k}`}
                    disabled={locked && k !== "tries"}
                    onChange={(e) => set({ [k]: e.target.value })}
                    style={{ ...S.input, width: "100%", minWidth: 0 }} />
                </label>
              ))}
            </div>
            {form.mode === "team" && (
              <div style={CA.numbers}>
                <label style={S.newsField}><span style={S.fieldCap}>{c.goal}</span>
                  <input type="number" min={5} max={100} value={form.goal} disabled={locked}
                    data-field="contest-goal" onChange={(e) => set({ goal: e.target.value })}
                    style={{ ...S.input, width: "100%", minWidth: 0 }} /></label>
                <label style={S.newsField}><span style={S.fieldCap}>{c.minTeam}</span>
                  <input type="number" min={1} max={1000} value={form.min_team} disabled={locked}
                    onChange={(e) => set({ min_team: e.target.value })}
                    style={{ ...S.input, width: "100%", minWidth: 0 }} /></label>
              </div>
            )}
            {form.mode === "team" && <p style={S.hint}>{c.goalHint} {c.minTeamHint}</p>}

            <label style={{ ...S.newsField, display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={form.popup} onChange={(e) => set({ popup: e.target.checked })} />
              <span style={S.fieldCap}>{c.popup}</span></label>

            <label style={{ ...S.newsField, display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={form.badgeOn} data-field="contest-badge-on"
                onChange={(e) => set({ badgeOn: e.target.checked })} />
              <span style={S.fieldCap}>{c.badge}</span></label>
            {form.badgeOn && (
              <div style={CA.badgeBox}>
                <div style={S.newsDates}>
                  <label style={S.newsField}><span style={S.fieldCap}>{c.badgeName}</span>
                    <input value={form.badge.name_tr} maxLength={60} data-field="contest-badge-name"
                      onChange={(e) => setBadge({ name_tr: e.target.value })}
                      style={{ ...S.input, width: "100%", minWidth: 0 }} /></label>
                  <label style={S.newsField}><span style={S.fieldCap}>{c.badgeNameEn}</span>
                    <input value={form.badge.name_en} maxLength={60}
                      onChange={(e) => setBadge({ name_en: e.target.value })}
                      style={{ ...S.input, width: "100%", minWidth: 0 }} /></label>
                </div>
                <label style={S.newsField}><span style={S.fieldCap}>{c.badgeWhat}</span>
                  <textarea value={form.badge.what_tr} rows={2} maxLength={300}
                    data-field="contest-badge-what"
                    onChange={(e) => setBadge({ what_tr: e.target.value })}
                    style={{ ...S.textarea, minHeight: 52 }} /></label>
                <label style={S.newsField}><span style={S.fieldCap}>{c.badgeWhatEn}</span>
                  <textarea value={form.badge.what_en} rows={2} maxLength={300}
                    onChange={(e) => setBadge({ what_en: e.target.value })}
                    style={{ ...S.textarea, minHeight: 52 }} /></label>
                <label style={S.newsField}><span style={S.fieldCap}>{c.badgeGroup}</span>
                  <select value={form.badge.category} style={{ ...S.select, marginTop: 0 }}
                    onChange={(e) => setBadge({ category: e.target.value })}>
                    {["super", "mega", "ultra", "marks"].map((g) => (
                      <option key={g} value={g}>{c.groups[g]}</option>))}
                  </select></label>
                <label style={S.newsField}><span style={S.fieldCap}>{c.awardTo}</span>
                  <select value={form.award_to} disabled={locked} data-field="contest-award-to"
                    style={{ ...S.select, marginTop: 0 }}
                    onChange={(e) => set({ award_to: e.target.value })}>
                    {awardChoices.map((k) => <option key={k} value={k}>{c.award[k]}</option>)}
                  </select></label>
                {form.award_to === "top" && (
                  <label style={S.newsField}><span style={S.fieldCap}>{c.topN}</span>
                    <input type="number" min={1} max={500} value={form.award_top}
                      onChange={(e) => set({ award_top: e.target.value })}
                      style={{ ...S.input, width: 120, minWidth: 0 }} /></label>
                )}
                {view?.award ? (
                  <AwardPicture t={t} award={view.award} offline={offline}
                    reload={() => openOne(view.id)} />
                ) : <p style={S.hint}>{c.picAfter}</p>}
              </div>
            )}

            {reach != null && <p style={S.hint} data-reach={reach}>{c.reach.replace("{n}", reach)}</p>}

            {canWrite && (
              <div style={S.actions}>
                <button type="button" style={{ ...S.primary, ...(busy || !ready ? S.disabled : null) }}
                  disabled={busy} onClick={save} data-action="contest-save">{c.save}</button>
                {view && view.state === "draft" && (
                  <button type="button" style={S.ghost} disabled={busy}
                    onClick={() => changeState("published")} data-action="contest-publish">
                    {c.publish}</button>
                )}
                {view && view.state === "published" && !view.locked && (
                  <button type="button" style={S.ghost} disabled={busy}
                    onClick={() => changeState("draft")}>{c.toDraft}</button>
                )}
                {view && view.state === "draft" && !view.locked && (
                  <button type="button" style={S.ghost} disabled={busy} onClick={remove}>
                    {c.remove}</button>
                )}
                {view && view.state !== "cancelled" && view.state !== "draft" && (
                  asking ? (
                    <span style={CA.ask}>{c.cancelAsk}
                      <button type="button" style={S.smallGhost} onClick={() => changeState("cancelled")}
                        data-action="contest-cancel-yes">{c.yes}</button>
                      <button type="button" style={S.smallGhost} onClick={() => setAsking(false)}>
                        {c.no}</button>
                    </span>
                  ) : (
                    <button type="button" style={S.ghost} disabled={busy}
                      onClick={() => setAsking(true)} data-action="contest-cancel">{c.cancel}</button>
                  )
                )}
              </div>
            )}
          </section>

          <div style={S.stack}>
            <section style={S.card} data-panel="contest-preview">
              <ContestScene scene={form.scene} progress={preview / 100} pulse={1}
                team={form.mode === "team"} id="adm-preview" lang={lang}
                centre={form.scene === "plain" && form.badgeOn && view?.award
                  ? awardSrc(view.award) : null} />
              <label style={S.newsField}>
                <span style={S.fieldCap}>{c.preview.replace("{p}", preview)}</span>
                <input type="range" min={0} max={100} value={preview}
                  onChange={(e) => setPreview(Number(e.target.value))} />
              </label>
              <p style={S.hint}>{sceneWords(form.scene, preview / 100, 1, lang)}</p>
            </section>
            <ContestWordsPreview c={c} lang={lang} form={form} />
            {view && <ContestResults c={c} lang={lang} view={view} canWrite={canWrite}
              busy={busy} onSettle={settle} />}
          </div>
        </div>
      )}
    </div>
  );
}

/* What people will read: a line after a solve and after a miss, the closing
   messages and the contest's message, as the form stands. */
function ContestWordsPreview({ c, lang, form }) {
  const own = { win: form[`win_${lang}`] || form.win_tr, lose: form[`lose_${lang}`] || form.lose_tr,
                lesson: form[`lesson_${lang}`] || form.lesson_tr };
  const win = closingWords(form.scene, "win", lang, own);
  const lose = closingWords(form.scene, "lose", lang, own);
  return (
    <section style={S.card} data-panel="contest-words-preview">
      <div style={S.cardHead}>{c.seen}</div>
      <div style={CA.said}><span style={S.fieldCap}>{c.afterSolve}</span>
        <p style={CA.saidText}>{tryLine(form.scene, true, 0, lang)}</p></div>
      <div style={CA.said}><span style={S.fieldCap}>{c.afterMiss}</span>
        <p style={CA.saidText}>{tryLine(form.scene, false, 0, lang)}</p></div>
      <div style={CA.said}><span style={S.fieldCap}>{c.win}</span>
        <p style={CA.saidText}><strong style={{ display: "block" }}>{win.head}</strong>{win.body}</p></div>
      <div style={CA.said}><span style={S.fieldCap}>{c.lose}</span>
        <p style={CA.saidText}><strong style={{ display: "block" }}>{lose.head}</strong>{lose.body}</p></div>
      <div style={CA.said}><span style={S.fieldCap}>{c.lesson}</span>
        <p style={CA.saidText} data-preview-lesson>{win.lesson ?? c.noLesson}</p></div>
    </section>
  );
}

function ContestResults({ c, lang, view, canWrite, busy, onSettle }) {
  const pctText = (x) => `${lang === "tr" ? "%" : ""}${Math.round((x ?? 0) * 100)}${lang === "tr" ? "" : "%"}`;
  return (
    <section style={S.card} data-panel="contest-results">
      <div style={S.cardHead}>{c.results} · {c.phase[view.phase]}</div>
      <div style={CA.stats}>
        {[[c.reachN, view.reach], [c.players, view.players], [c.triesN, view.tries_finished],
          [c.solves, view.solves]].map(([k, v]) => (
          <div key={k} style={CA.stat}><div style={CA.statNum}>{v}</div><div style={S.hint}>{k}</div></div>
        ))}
      </div>
      <table style={S.table}>
        <thead><tr><th style={S.th}>{c.caseCol}</th><th style={S.th}>{c.solves}</th>
          <th style={S.th}>{c.meanCol}</th></tr></thead>
        <tbody>{view.cases.map((x) => (
          <tr key={x.id}><td style={S.td}>{x.title}</td><td style={S.td}>{x.solved}</td>
            <td style={S.td}>{x.mean == null ? "—" : pctText(x.mean)}</td></tr>))}</tbody>
      </table>
      {view.mode === "team" && view.teams.length > 0 && (
        <table style={S.table}>
          <thead><tr><th style={S.th}>#</th><th style={S.th}>{c.teamCol}</th>
            <th style={S.th}>{c.sizeCol}</th><th style={S.th}>{c.solves}</th>
            <th style={S.th}>{c.progressCol}</th></tr></thead>
          <tbody>{view.teams.slice(0, 30).map((x) => (
            <tr key={x.unit_id}><td style={S.td}>{x.rank}</td><td style={S.td}>{x.name}</td>
              <td style={S.td}>{x.size}</td><td style={S.td}>{x.solves}/{x.needed}</td>
              <td style={S.td}>{pctText(x.progress)}</td></tr>))}</tbody>
        </table>
      )}
      {view.people.length > 0 && (
        <table style={S.table}>
          <thead><tr><th style={S.th}>#</th><th style={S.th}>{c.personCol}</th>
            <th style={S.th}>{c.pointsCol}</th><th style={S.th}>{c.solvedCol}</th></tr></thead>
          <tbody>{view.people.map((x, i) => (
            <tr key={i}><td style={S.td}>{x.rank}</td><td style={S.td}>{x.username ?? "—"}</td>
              <td style={S.td}>{x.points}</td><td style={S.td}>{x.solved}</td></tr>))}</tbody>
        </table>
      )}
      {view.settled_at && (
        <p style={S.hint}>{c.settled.replace("{date}", new Date(view.settled_at).toLocaleString(
          lang === "tr" ? "tr-TR" : "en-GB"))}</p>
      )}
      {canWrite && view.phase === "ended" && !view.settled_at && (
        <div style={S.actions}>
          <button type="button" style={S.ghost} disabled={busy} onClick={onSettle}
            data-action="contest-settle">{c.settle}</button>
        </div>
      )}
    </section>
  );
}

const CA = {
  row: { display: "flex", alignItems: "center", gap: 12, padding: "10px 0",
         borderTop: `1px solid ${LINE}` },
  ok: { fontSize: 13.5, color: "var(--good-text)", background: "var(--good-soft)",
        border: "1px solid var(--good-line)", borderRadius: 9, padding: "8px 12px" },
  choices: { display: "flex", flexWrap: "wrap", gap: "6px 18px" },
  choice: { display: "inline-flex", alignItems: "center", gap: 7, fontSize: 14 },
  pickList: { maxHeight: 220, overflowY: "auto", border: `1px solid ${LINE}`, borderRadius: 9,
              padding: 4, marginTop: 6 },
  pick: { display: "flex", alignItems: "center", gap: 8, padding: "6px 6px", fontSize: 13.5,
          borderBottom: `1px solid ${LINE}` },
  status: { fontSize: 11, color: MUTED, border: `1px solid ${LINE}`, borderRadius: 99,
            padding: "1px 7px", flexShrink: 0 },
  statusLive: { color: "var(--warn-text)", borderColor: "var(--warn-line)" },
  numbers: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 10 },
  badgeBox: { border: `1px solid ${LINE}`, borderRadius: 10, padding: "4px 12px 12px",
              marginTop: 8 },
  ask: { display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap", fontSize: 13.5 },
  stats: { display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8,
           marginBottom: 8 },
  stat: { background: "var(--soft)", borderRadius: 9, padding: "8px 10px" },
  statNum: { fontSize: 19, fontWeight: 700 },
  wordsBox: { border: `1px solid ${LINE}`, borderRadius: 10, padding: "8px 12px 10px",
              margin: "10px 0 4px" },
  said: { padding: "7px 0", borderTop: `1px solid ${LINE}` },
  saidText: { fontSize: 13.5, lineHeight: 1.5, margin: "3px 0 0" },
};

/* --------------------------------- publish -------------------------------- */

// The groups a case can be opened to, in the order they are shown.
const ROLE_KEYS = ["student", "academic", "admin_staff"];
// Core cases first, then open cases, then the cases of the week, as the server
// registers them.
const TYPE_RANK = { core: 0, open: 1, weekly: 2 };
// A file that names no audience reaches everyone.
const fileGroups = (c) => (c.audience?.length
  ? ROLE_KEYS.filter((r) => c.audience.includes(r)) : [...ROLE_KEYS]);
const sameGroups = (a, b) => a.length === b.length && a.every((r) => b.includes(r));
const groupsText = (t, groups) => (sameGroups(groups ?? [], ROLE_KEYS)
  ? t.everyoneShort : ROLE_KEYS.filter((r) => groups?.includes(r)).map((r) => t.roles[r]).join(", "));

/* Unit rules, as the targeting form of a case and the publishing of chosen
   cases set them: each unit included or left out, alone or with the units
   under it. */
function UnitRules({ t, units, rules, setRules, field, people = false }) {
  const addRule = (unit_id) =>
    setRules((r) => (r.some((x) => x.unit_id === unit_id)
      ? r : [...r, { unit_id, mode: "include", subtree: true }]));
  const setRule = (unit_id, patch) =>
    setRules((r) => r.map((x) => (x.unit_id === unit_id ? { ...x, ...patch } : x)));
  const drop = (unit_id) => setRules((r) => r.filter((x) => x.unit_id !== unit_id));
  return (
    <>
      {rules.map((r) => {
        const u = units.find((x) => x.id === r.unit_id) ?? { name: `#${r.unit_id}` };
        return (
          <div key={r.unit_id} style={S.rule} data-rule={r.unit_id}>
            <span style={{ ...S.ruleName, opacity: r.mode === "exclude" ? 0.65 : 1 }}>
              {u.name}
              {people && u.people != null && (
                <span style={S.rulePeople}> · {plural(t, "unitPeople", u.people)
                  .replace("{n}", u.people)}</span>
              )}
            </span>
            <div style={S.miniSeg}>
              {["include", "exclude"].map((m) => (
                <button key={m} type="button" onClick={() => setRule(r.unit_id, { mode: m })}
                  aria-pressed={r.mode === m} data-rule-mode={m}
                  style={{ ...S.miniBtn,
                           ...(r.mode === m
                               ? (m === "exclude" ? S.miniExclude : S.miniInclude) : null) }}>
                  {t[m]}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => setRule(r.unit_id, { subtree: !r.subtree })}
              style={S.subBtn} data-rule-subtree>{r.subtree ? t.subtree : t.onlyThis}</button>
            <button type="button" onClick={() => drop(r.unit_id)} style={S.dropBtn}
              aria-label={t.ruleDrop} data-rule-drop>✕</button>
          </div>
        );
      })}
      {rules.some((r) => r.mode === "exclude") && (
        <p style={S.note}>{t.excludeWins}</p>
      )}
      <select value="" onChange={(e) => e.target.value && addRule(+e.target.value)}
        style={S.select} data-field={field}>
        <option value="">{t.addRule}…</option>
        {units.filter((u) => u.depth > 0 && !rules.some((r) => r.unit_id === u.id))
          .map((u) => (
            <option key={u.id} value={u.id}>
              {"— ".repeat(u.depth - 1)}{u.name}
            </option>
          ))}
      </select>
    </>
  );
}

/* Case files on disk that are not published yet, as cards with their picture
   and opening lines. They can be chosen on their cards, by pasting their keys
   or all at once, and published with an opening and a closing time, so a wave
   or the case of a week can be set up ahead and opens by itself. Each card
   shows the groups its case will open to: those its file names, until they
   are changed on the card or for all the chosen cases at once. */
function Unregistered({ t, lang, keys, files, images, units, offline, reload }) {
  const list = useMemo(() => (files ?? keys.map((key) => ({ key, title: key }))).slice()
    .sort((a, b) => ((TYPE_RANK[a.type] ?? 3) - (TYPE_RANK[b.type] ?? 3))
      || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0)), [files, keys]);
  const [chosen, setChosen] = useState(() => new Set());
  // The groups chosen here for a case, by key. A case not in it opens to the
  // groups its file names.
  const [groups, setGroups] = useState(() => ({}));
  const [paste, setPaste] = useState("");
  const [pasteNote, setPasteNote] = useState(null);
  const [find, setFind] = useState("");
  const [kind, setKind] = useState("");
  const [area, setArea] = useState("");
  const [role, setRole] = useState("");
  const [onlyChosen, setOnlyChosen] = useState(false);
  const [bulk, setBulk] = useState(() => [...ROLE_KEYS]);
  const [bulkNote, setBulkNote] = useState(null);
  // Unit rules the chosen cases are published with.
  const [unitRules, setUnitRules] = useState([]);
  const [opens, setOpens] = useState("");
  const [closes, setCloses] = useState("");
  const [asking, setAsking] = useState(null);         // "chosen" | "all" | null
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState(null);
  // A key published or gone since is no longer offered.
  useEffect(() => {
    setChosen((c) => new Set([...c].filter((k) => keys.includes(k))));
    setGroups((g) => Object.fromEntries(Object.entries(g).filter(([k]) => keys.includes(k))));
  }, [keys]);
  if (!keys.length && !outcome) return null;

  const locale = lang === "tr" ? "tr-TR" : "en-GB";
  const needle = find.trim().toLocaleLowerCase(locale);
  const groupsOf = (c) => groups[c.key] ?? fileGroups(c);
  const shown = list.filter((c) =>
    (!needle || `${c.title} ${c.key}`.toLocaleLowerCase(locale).includes(needle))
    && (!kind || c.type === kind)
    && (!area || (c.dimensions ?? []).includes(area))
    && (!role || groupsOf(c).includes(role))
    && (!onlyChosen || chosen.has(c.key)));
  const areas = DIMENSIONS.map((d) => d.dimension)
    .filter((d) => list.some((c) => (c.dimensions ?? []).includes(d)));
  const kinds = ["core", "open", "weekly"].filter((k) => list.some((c) => c.type === k));

  const toggle = (key) => setChosen((c) => {
    const next = new Set(c);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  // A group switched on or off for one case. A case opens to one group at least.
  const flipGroup = (c, r) => setGroups((g) => {
    const now = g[c.key] ?? fileGroups(c);
    const next = now.includes(r) ? now.filter((x) => x !== r)
      : ROLE_KEYS.filter((x) => x === r || now.includes(x));
    if (!next.length) return g;
    const copy = { ...g };
    if (sameGroups(next, fileGroups(c))) delete copy[c.key]; else copy[c.key] = next;
    return copy;
  });
  const fileAgain = (keysBack) => setGroups((g) => {
    const copy = { ...g };
    for (const k of keysBack) delete copy[k];
    return copy;
  });
  const flipBulk = (r) => setBulk((b) => (b.includes(r) ? b.filter((x) => x !== r)
    : ROLE_KEYS.filter((x) => x === r || b.includes(x))));
  const applyBulk = () => {
    setGroups((g) => {
      const copy = { ...g };
      for (const c of list) {
        if (!chosen.has(c.key)) continue;
        if (sameGroups(bulk, fileGroups(c))) delete copy[c.key]; else copy[c.key] = [...bulk];
      }
      return copy;
    });
    setBulkNote(plural(t, "groupsApplied", chosen.size).replace("{n}", chosen.size));
  };
  const takePasted = () => {
    const wanted = [...new Set(paste.split(/[\s,;]+/).map((k) => k.trim()).filter(Boolean))];
    const found = wanted.filter((k) => keys.includes(k));
    const missing = wanted.filter((k) => !keys.includes(k));
    setChosen((c) => new Set([...c, ...found]));
    setPasteNote({ found: found.length, missing });
  };
  const iso = (v) => (v ? new Date(v).toISOString() : null);
  const whenText = (v, empty) => (v ? when(new Date(v).toISOString(), lang) : empty);
  const ask = (which) => {
    setOutcome(null);
    if (which === "chosen") {
      const o = opens ? new Date(opens).getTime() : Date.now();
      if (closes && new Date(closes).getTime() <= o) { setOutcome({ note: t.closeBeforeOpen }); return; }
      if (closes && new Date(closes).getTime() <= Date.now()) { setOutcome({ note: t.closePast }); return; }
    }
    setAsking(which);
  };
  // Only the groups chosen here are sent: the server opens every other case to
  // the groups its file names, as its card shows.
  const changedFor = (wanted) => Object.fromEntries(
    Object.entries(groups).filter(([k]) => wanted.has(k)));
  const go = async () => {
    if (offline) { setOutcome({ note: t.notSaved }); setAsking(null); return; }
    setBusy(true);
    try {
      const r = asking === "all"
        ? await admin.publishAll(changedFor(new Set(keys)))
        : await admin.publishChosen([...chosen], iso(opens), iso(closes), changedFor(chosen),
                                    unitRules);
      setOutcome({ ...r, which: asking });
      // The next set starts from empty fields, so no date or unit is carried
      // over to it.
      if (asking === "chosen") {
        setChosen(new Set()); setPaste(""); setPasteNote(null); setOpens(""); setCloses("");
        setBulkNote(null); setUnitRules([]);
      }
      reload();
    } catch (e) { setOutcome({ note: e.message }); }
    finally { setBusy(false); setAsking(null); }
  };
  const n = chosen.size;
  // The unit rules about to be applied, in words.
  const unitSum = () => `${t.unitsSum} ${unitRules.map((r) => {
    const u = (units ?? []).find((x) => x.id === r.unit_id);
    return `${u?.name ?? `#${r.unit_id}`} (${t[r.mode].toLocaleLowerCase(locale)}, `
      + `${r.subtree ? t.subtree : t.onlyThis})`;
  }).join(", ")}.`;
  // How many of the cases about to be published open to each group.
  const groupSum = (wanted) => {
    const counted = list.filter((c) => wanted.has(c.key));
    return `${t.groupsSum} ${ROLE_KEYS.map((r) =>
      `${t.roles[r]} ${counted.filter((c) => groupsOf(c).includes(r)).length}`).join(", ")}.`;
  };

  return (
    <section style={S.card} data-panel="unregistered">
      {keys.length > 0 && (
        <>
          <div style={S.cardHead}>{t.unregistered} ({keys.length})</div>
          <p style={S.hint}>{files ? t.unregisteredWhat : t.unregisteredWhatPlain}</p>

          <div style={S.filterRow}>
            <label style={S.filterField}>
              <span style={S.filterCap}>{t.findLabel}</span>
              <input type="search" value={find} onChange={(e) => setFind(e.target.value)}
                placeholder={t.findPlaceholder} style={S.formInput} data-field="find-case" />
            </label>
            {kinds.length > 1 && (
              <label style={S.filterField}>
                <span style={S.filterCap}>{t.kindLabel}</span>
                <select value={kind} onChange={(e) => setKind(e.target.value)}
                  style={S.filterSelect} data-field="find-kind">
                  <option value="">{t.kindAll}</option>
                  {kinds.map((k) => <option key={k} value={k}>{t.typeNames[k] ?? k}</option>)}
                </select>
              </label>
            )}
            {areas.length > 1 && (
              <label style={S.filterField}>
                <span style={S.filterCap}>{t.areaLabel}</span>
                <select value={area} onChange={(e) => setArea(e.target.value)}
                  style={S.filterSelect} data-field="find-area">
                  <option value="">{t.areaAll}</option>
                  {areas.map((d) => <option key={d} value={d}>{t.dims[d] ?? d}</option>)}
                </select>
              </label>
            )}
            {files && (
              <label style={S.filterField}>
                <span style={S.filterCap}>{t.groupLabel}</span>
                <select value={role} onChange={(e) => setRole(e.target.value)}
                  style={S.filterSelect} data-field="find-group">
                  <option value="">{t.groupAll}</option>
                  {ROLE_KEYS.map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}
                </select>
              </label>
            )}
          </div>
          <div style={{ ...S.actions, marginTop: 4 }}>
            <button type="button" style={S.smallGhost} data-action="choose-shown"
              onClick={() => setChosen((c) => new Set([...c, ...shown.map((x) => x.key)]))}>
              {t.chooseShown} ({shown.length})</button>
            <button type="button" style={S.smallGhost} data-action="clear-chosen"
              onClick={() => setChosen(new Set())} disabled={!n}>{t.clearChosen}</button>
            <label style={{ ...CA.choice, fontSize: 12.5, color: MUTED }}>
              <input type="checkbox" checked={onlyChosen} data-field="only-chosen"
                onChange={(e) => setOnlyChosen(e.target.checked)} />
              {t.onlyChosen}
            </label>
            <span style={S.mono} data-chosen={n}>
              {plural(t, "chosenCount", n).replace("{n}", n)}</span>
          </div>

          {shown.length === 0 && <p style={S.hint}>{t.shownNone}</p>}
          <div style={{ ...S.pickGrid, ...(shown.length ? null : { display: "none" }) }} role="list"
            aria-label={t.unregistered} data-pick-grid>
            {shown.map((c) => {
              const on = chosen.has(c.key);
              const mine = groupsOf(c);
              const pic = images?.[c.key];
              return (
                <div key={c.key} role="listitem" data-unregistered={c.key}
                  style={{ ...S.pickCard, ...(on ? S.pickCardOn : null) }}>
                  <label style={S.pickLabel}>
                    <span style={S.pickPic}>
                      {pic
                        ? <img src={admin.caseImageUrl(c.key, pic.version)} alt="" loading="lazy"
                            decoding="async" style={S.pickImg} />
                        : (
                          <svg viewBox="-8 -8 16 16" width="38" height="38" aria-hidden="true"
                            style={{ color: MUTED }}>
                            <DimGlyph name={DIM_GLYPH[c.dimensions?.[0]] ?? "brief"} />
                          </svg>
                        )}
                      <span style={S.pickCheckBox}>
                        <input type="checkbox" checked={on} onChange={() => toggle(c.key)}
                          aria-label={c.title} style={S.pickCheck} />
                      </span>
                    </span>
                    <span style={S.pickBody}>
                      <span style={S.pickKind}>
                        {[c.type && (t.typeNames[c.type] ?? c.type),
                          c.minutes ? `${c.minutes} ${t.minutesShort}` : null]
                          .filter(Boolean).join(" · ")}
                      </span>
                      <span style={S.pickTitle} data-user-content>{c.title}</span>
                      {c.preview && <span style={S.pickPreview} data-user-content>{c.preview}</span>}
                      {c.dimensions?.length > 0 && (
                        <span style={S.pickAreas}>
                          {c.dimensions.map((d) => t.dims[d] ?? d).join(" · ")}</span>
                      )}
                    </span>
                  </label>
                  {files && (
                    <div style={S.pickGroups} role="group"
                      aria-label={t.groupsOfCase.replace("{title}", c.title)}>
                      {ROLE_KEYS.map((r) => {
                        const has = mine.includes(r);
                        const last = has && mine.length === 1;
                        return (
                          <button key={r} type="button" aria-pressed={has} data-group={r}
                            onClick={() => flipGroup(c, r)} title={last ? t.groupsOne : undefined}
                            style={{ ...S.groupChip, ...(has ? S.groupChipOn : null) }}>
                            {t.roles[r]}</button>
                        );
                      })}
                      {groups[c.key] && (
                        <button type="button" onClick={() => fileAgain([c.key])}
                          style={S.groupUndo} title={t.groupsUndoTitle}
                          data-action="groups-undo">{t.groupsUndo}</button>
                      )}
                    </div>
                  )}
                  <span style={S.pickKey}>{c.key}</span>
                </div>
              );
            })}
          </div>

          <details style={S.pasteBox} data-panel="paste">
            <summary style={S.pasteHead}>{t.pasteHead}</summary>
            <label style={S.fieldCap} htmlFor="unreg-paste">{t.pasteLabel}</label>
            <textarea id="unreg-paste" value={paste} onChange={(e) => setPaste(e.target.value)}
              placeholder={t.pastePlaceholder} style={{ ...S.textarea, fontFamily: MONO, fontSize: 12 }}
              data-field="paste-keys" rows={3} />
            <div style={{ ...S.actions, marginTop: 6 }}>
              <button type="button" onClick={takePasted} disabled={!paste.trim()}
                style={{ ...S.smallGhost, ...(!paste.trim() ? S.disabled : null) }}
                data-action="take-pasted">{t.pasteApply}</button>
              {pasteNote && (
                <span style={S.hint} role="status" data-paste-note>
                  {plural(t, "pasteDone", pasteNote.found).replace("{n}", pasteNote.found)}
                  {pasteNote.missing.length > 0 && (
                    <> {t.pasteUnknown.replace("{keys}", pasteNote.missing.join(", "))}</>
                  )}
                </span>
              )}
            </div>
          </details>

          {files && (
            <div style={S.groupBox} data-panel="chosen-groups">
              <div style={S.fieldCap}>{t.groupsHead}</div>
              <p style={S.hint}>{t.groupsWhat}</p>
              <div style={S.pickGroups}>
                {ROLE_KEYS.map((r) => (
                  <button key={r} type="button" aria-pressed={bulk.includes(r)}
                    onClick={() => flipBulk(r)} data-bulk-group={r}
                    style={{ ...S.groupChip, ...(bulk.includes(r) ? S.groupChipOn : null) }}>
                    {t.roles[r]}</button>
                ))}
              </div>
              <div style={{ ...S.actions, marginTop: 2 }}>
                <button type="button" onClick={applyBulk} disabled={!n || !bulk.length}
                  data-action="apply-groups"
                  style={{ ...S.smallPrimary, ...(!n || !bulk.length ? S.disabled : null) }}>
                  {t.groupsApply}</button>
                <button type="button" disabled={!n} data-action="chosen-groups-undo"
                  onClick={() => { fileAgain([...chosen]); setBulkNote(t.groupsBack); }}
                  style={{ ...S.smallGhost, ...(!n ? S.disabled : null) }}>{t.groupsFiles}</button>
              </div>
              {bulkNote && <p style={S.hint} role="status" data-groups-note>{bulkNote}</p>}
              {units && (
                <div style={S.unitBox} data-panel="chosen-units">
                  <div style={S.fieldCap}>{t.unitsHead}</div>
                  <p style={S.hint}>{unitRules.length ? t.unitsSome : t.unitsNone}</p>
                  <UnitRules t={t} units={units} rules={unitRules} setRules={setUnitRules}
                    field="chosen-unit" people />
                </div>
              )}
            </div>
          )}

          <div style={S.formGrid}>
            <label style={S.formField}>
              <span style={S.fieldCap}>{t.opensLabel}</span>
              <input type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)}
                style={S.formInput} data-field="chosen-opens" />
              <span style={S.hint}>{t.opensHint}</span>
            </label>
            <label style={S.formField}>
              <span style={S.fieldCap}>{t.closesLabel}</span>
              <input type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)}
                style={S.formInput} data-field="chosen-closes" />
              <span style={S.hint}>{t.closesHint}</span>
            </label>
          </div>

          {!asking ? (
            <div style={S.actions}>
              <button type="button" onClick={() => ask("chosen")} disabled={!n || busy}
                style={{ ...S.smallPrimary, ...(!n || busy ? S.disabled : null) }}
                data-action="publish-chosen">
                {t.publishChosen} ({n})
              </button>
              <button type="button" onClick={() => ask("all")} disabled={busy} style={S.smallGhost}
                data-action="import-all">
                {t.importAll} ({keys.length})
              </button>
            </div>
          ) : (
            <div style={S.confirm}>
              <p style={S.confirmBody}>
                {asking === "all"
                  ? plural(t, "importConfirm", keys.length).replace("{n}", keys.length)
                  : plural(t, "chosenConfirm", n).replace("{n}", n)
                    .replace("{opens}", whenText(opens, t.opensNow))
                    .replace("{closes}", whenText(closes, t.closesNever))}
                {files && <> {groupSum(asking === "all" ? new Set(keys) : chosen)}</>}
                {unitRules.length > 0 && <> {asking === "all" ? t.unitsNotAll : unitSum()}</>}
              </p>
              <div style={S.actions}>
                <button onClick={go} disabled={busy} style={S.smallPrimary}
                  data-action={asking === "all" ? "import-confirm" : "publish-chosen-confirm"}>
                  {busy ? "…" : t.importYes}</button>
                <button onClick={() => setAsking(null)} style={S.smallGhost}>{t.cancel}</button>
              </div>
            </div>
          )}
        </>
      )}
      {outcome?.published && (
        <p style={{ ...S.hint, color: GOOD }} role="status" data-published={outcome.published.length}>
          {outcome.which === "chosen"
            ? <>{plural(t, "chosenDone", outcome.published.length)
                .replace("{n}", outcome.published.length)}
              {outcome.publish_at && ` ${t.chosenOpens.replace("{opens}", when(outcome.publish_at, lang))}`}</>
            : plural(t, "imported", outcome.published.length).replace("{n}", outcome.published.length)}
        </p>
      )}
      {outcome?.already?.length > 0 && (
        <p style={S.hint}>{t.alreadyOut.replace("{keys}", outcome.already.join(", "))}</p>
      )}
      {outcome?.unknown?.length > 0 && (
        <p style={S.hint}>{t.notOnDisk.replace("{keys}", outcome.unknown.join(", "))}</p>
      )}
      {outcome?.languages?.changed?.length > 0 && (
        <p style={{ ...S.hint, color: GOOD }} role="status" data-languages-added>
          {plural(t, "languagesAdded", outcome.languages.changed.length)
            .replace("{n}", outcome.languages.changed.length)}
        </p>
      )}
      {outcome?.failed?.length > 0 && (
        <div style={S.hint}>
          {plural(t, "importFailed", outcome.failed.length).replace("{n}", outcome.failed.length)}
          {outcome.failed.map((f) => (
            <div key={f.key} style={S.mono}>{f.key}: {f.error}</div>
          ))}
        </div>
      )}
      {outcome?.note && <p style={S.hint} role="alert">{outcome.note}</p>}
    </section>
  );
}

function Publish({ t, lang, narrow, live, offline, reload }) {
  const cases = live.cases;
  const [sel, setSel] = useState(cases[0]?.key ?? null);
  const [audience, setAudience] = useState(cases[0]?.audience ?? []);
  // The unit rules the case has, so saving a new audience keeps them.
  const [rules, setRules] = useState(cases[0]?.target_rules ?? []);
  // What the list of published cases shows.
  const [listFind, setListFind] = useState("");
  const [listGroup, setListGroup] = useState("");
  const [listState, setListState] = useState("");
  const [flash, setFlash] = useState(null);
  const [reach, setReach] = useState(() => computeReach(audience, rules, live.units));
  const [busy, setBusy] = useState(false);
  // When the chosen case opens and closes, as the date fields hold them.
  const [opens, setOpens] = useState(() => localInput(cases[0]?.publish_at));
  const [closes, setCloses] = useState(() => localInput(cases[0]?.close_at));
  const [dateFlash, setDateFlash] = useState(null);

  const caseDef = cases.find((c) => c.key === sel) ?? cases[0] ?? null;
  const [revise, revising] = useRevise(t, offline);
  // The date fields follow the case as the server last described it.
  useEffect(() => {
    setOpens(localInput(caseDef?.publish_at));
    setCloses(localInput(caseDef?.close_at));
  }, [caseDef?.key, caseDef?.publish_at, caseDef?.close_at]);
  // So do its groups and unit rules.
  const savedGroups = (caseDef?.audience ?? []).join(",");
  const savedRules = JSON.stringify(caseDef?.target_rules ?? []);
  useEffect(() => {
    setAudience(caseDef?.audience ?? []);
    setRules(caseDef?.target_rules ?? []);
  }, [caseDef?.key, savedGroups, savedRules]);

  /* The preview is a request, so it is debounced and rapid edits send a
     single query. */
  useEffect(() => {
    if (offline || !caseDef) {
      setReach(computeReach(audience, rules, live.units));
      return;
    }
    const id = setTimeout(() => {
      admin.reach(caseDef.key, audience, rules)
        .then((r) => setReach({
          by_role: r.by_role, total: r.total,
          units: (r.top_units ?? []).map((u) => ({ id: u.name, name: u.name, people: u.people })),
        }))
        .catch(() => setReach(computeReach(audience, rules, live.units)));
    }, 250);
    return () => clearTimeout(id);
  }, [audience, rules, caseDef, offline, live.units]);

  const pick = (key) => {
    const c = cases.find((x) => x.key === key);
    setSel(key); setAudience(c?.audience ?? []); setRules(c?.target_rules ?? []); setFlash(null);
    setOpens(localInput(c?.publish_at)); setCloses(localInput(c?.close_at)); setDateFlash(null);
  };

  const save = async () => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true);
    try { await admin.saveTargeting(caseDef.key, audience, rules); setFlash(t.saved); reload(); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };

  /* A case waiting for its opening is opened now; its closing time stays as
     it was while that still lies ahead. */
  const publish = async () => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true);
    try {
      await admin.saveTargeting(caseDef.key, audience, rules);
      const now = new Date();
      const close = caseDef.close_at && new Date(caseDef.close_at) > now ? caseDef.close_at : null;
      await admin.reschedule(caseDef.key, now.toISOString(), close);
      setFlash(t.published);
      reload();
    } catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };

  const saveDates = async () => {
    if (offline) { setDateFlash(t.notSaved); return; }
    const open = opens ? new Date(opens) : new Date();
    if (closes && new Date(closes) <= open) { setDateFlash(t.closeBeforeOpen); return; }
    setBusy(true);
    try {
      await admin.reschedule(caseDef.key, open.toISOString(),
                             closes ? new Date(closes).toISOString() : null);
      setOpens(localInput(open.toISOString()));
      setDateFlash(t.datesSaved);
      reload();
    } catch (e) { setDateFlash(e.message); }
    finally { setBusy(false); }
  };
  const toggleRole = (role) =>
    setAudience((a) => (a.includes(role) ? a.filter((x) => x !== role) : [...a, role]));
  const listLocale = lang === "tr" ? "tr-TR" : "en-GB";
  const listNeedle = listFind.trim().toLocaleLowerCase(listLocale);
  const listed = cases.filter((c) =>
    (!listNeedle || `${c.title} ${c.key}`.toLocaleLowerCase(listLocale).includes(listNeedle))
    && (!listGroup || (c.audience ?? []).includes(listGroup))
    && (!listState || c.status === listState));

  /* A fresh installation has no cases and this is the first screen an
     administrator opens, so the empty state is returned before caseDef is
     read (the shell has no error boundary around this panel). */
  const waiting = (
    <Unregistered t={t} lang={lang} keys={live.unregistered} files={live.unregisteredCases}
      images={live.images} units={live.units} offline={offline} reload={reload} />
  );
  if (!caseDef) {
    return (
      <>
        <section style={S.card}>
          <div style={S.cardHead}>{t.cases}</div>
          <p style={S.note}>{t.noCasesYet}</p>
        </section>
        {waiting}
      </>
    );
  }

  return (
    <>
    {waiting}
    <div style={{ ...S.split, gridTemplateColumns: narrow ? "1fr" : "300px 1fr" }}>
      <section style={S.card} data-panel="cases">
        <div style={S.cardHead}>{t.cases} ({cases.length})</div>
        {cases.length > 6 && (
          <div style={{ ...S.filterRow, marginTop: 0 }}>
            <label style={{ ...S.filterField, flexBasis: "100%" }}>
              <span style={S.filterCap}>{t.findLabel}</span>
              <input type="search" value={listFind} onChange={(e) => setListFind(e.target.value)}
                placeholder={t.findPlaceholder} style={S.formInput} data-field="list-find" />
            </label>
            <label style={{ ...S.filterField, flexBasis: 110 }}>
              <span style={S.filterCap}>{t.groupLabel}</span>
              <select value={listGroup} onChange={(e) => setListGroup(e.target.value)}
                style={S.filterSelect} data-field="list-group">
                <option value="">{t.groupAll}</option>
                {ROLE_KEYS.map((r) => <option key={r} value={r}>{t.roles[r]}</option>)}
              </select>
            </label>
            <label style={{ ...S.filterField, flexBasis: 110 }}>
              <span style={S.filterCap}>{t.stateLabel}</span>
              <select value={listState} onChange={(e) => setListState(e.target.value)}
                style={S.filterSelect} data-field="list-state">
                <option value="">{t.stateAll}</option>
                {["live", "scheduled", "archived"].map((st) => (
                  <option key={st} value={st}>{t.stateNames[st]}</option>
                ))}
              </select>
            </label>
          </div>
        )}
        <div style={S.caseList}>
          {listed.length === 0 && <p style={S.hint}>{t.listNone}</p>}
          {listed.map((c) => (
            <button key={c.key} onClick={() => pick(c.key)} data-case-row={c.key}
              style={{ ...S.caseRow, ...(sel === c.key ? S.caseOn : null) }}>
              <span style={S.rowTop}>
                <span style={S.caseTitleRow}>
                  <Icon name={c.type === "weekly" ? "weekly" : "core"} size={15}
                    style={{ color: ACCENT }} />
                  <span style={S.caseTitle} data-user-content>{c.title}</span>
                </span>
                <StatusPill t={t} status={c.status} />
              </span>
              <span style={S.caseMeta}>
                {(c.locales ?? []).map((l) => (
                  <span key={l} style={S.langChip} data-case-lang={l}
                    title={t.caseLangsTitle.replace("{l}",
                      (c.locales ?? []).map((x) => t.caseLangs[x] ?? x).join(", "))}>
                    {l.toUpperCase()}
                  </span>
                ))}
                {c.key} · {plural(t, "caseAttempts", c.attempts ?? 0).replace("{n}", c.attempts ?? 0)}
                {c.rules > 0 && ` · ${plural(t, "caseRules", c.rules).replace("{n}", c.rules)}`}
              </span>
              <span style={S.caseGroups} data-case-groups>{groupsText(t, c.audience)}</span>
            </button>
          ))}
        </div>
      </section>

      <section style={S.card}>
        <div style={S.headRow}>
          <div style={{ ...S.cardHead, marginBottom: 0 }} data-user-content>{caseDef.title}</div>
          <CaseVersions t={t} caseKey={caseDef.key} locales={caseDef.locales} revise={revise}
            canAdd />
        </div>
        <ReviseNote t={t} note={revising} caseKey={caseDef.key} />
        <CasePicture t={t} caseKey={caseDef.key} info={live.images[caseDef.key] ?? null}
          canWrite={live.who.can_write} offline={offline} reload={reload} />

        <div style={S.blockLabel}>{t.audience}</div>
        <div style={S.chips}>
          {["student", "academic", "admin_staff"].map((role) => (
            <button key={role} onClick={() => toggleRole(role)}
              style={{ ...S.chip, ...(audience.includes(role) ? S.chipOn : null) }}>
              {t.roles[role]}
            </button>
          ))}
        </div>

        <div style={S.blockLabel}>{t.targeting}</div>
        {rules.length === 0 && <p style={S.hint}>{t.everyone}</p>}
        <UnitRules t={t} units={live.units} rules={rules} setRules={setRules} field="add-rule" />

        <div style={S.reachBox}>
          <div style={S.reachTop}>
            <div>
              <div style={S.reachNum} data-reach>{reach.total}</div>
              <div style={S.reachCap}>{t.reach}</div>
            </div>
            <div style={S.reachRoles}>
              {Object.entries(reach.by_role).map(([role, n]) => (
                <div key={role} style={S.reachRole}>
                  <span style={S.mono}>{n}</span>
                  <span style={S.reachRoleName}>{t.roles[role]}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={S.reachHint}>{t.reachHint}</div>
          {reach.units.length > 0 && (
            <>
              <div style={S.blockLabel}>{t.topUnits}</div>
              <div style={S.bars}>
                {reach.units.map((u) => (
                  <div key={u.id} style={S.barRow}>
                    <span style={S.barName}>{u.name}</span>
                    <span style={S.barTrack}>
                      <span style={{ ...S.barFill,
                        width: `${(u.people / reach.units[0].people) * 100}%` }} />
                    </span>
                    <span style={S.mono}>{u.people}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div style={S.actions}>
          <button onClick={save} disabled={busy} style={S.ghost}>{t.save}</button>
          {caseDef.status === "scheduled" && (
            <button onClick={publish} disabled={reach.total === 0 || busy} data-action="publish-now"
              style={{ ...S.primary, ...(reach.total === 0 || busy ? S.disabled : null) }}>
              {busy ? "…" : t.publishNow}
            </button>
          )}
          {flash && <span style={S.flash}>{flash}</span>}
        </div>

        <div style={S.blockLabel}>{t.datesHead}</div>
        <div style={S.dateRow}>
          <label style={S.formField}>
            <span style={S.fieldCap}>{t.opensLabel}</span>
            <input type="datetime-local" value={opens} onChange={(e) => setOpens(e.target.value)}
              style={S.formInput} data-field="case-opens" />
          </label>
          <label style={S.formField}>
            <span style={S.fieldCap}>{t.closesLabel}</span>
            <input type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)}
              style={S.formInput} data-field="case-closes" />
          </label>
        </div>
        <p style={S.hint}>{t.datesWhat}</p>
        <div style={{ ...S.actions, marginTop: 8 }}>
          <button onClick={saveDates} disabled={busy} style={S.ghost}
            data-action="save-dates">{t.saveDates}</button>
          {dateFlash && <span style={S.flash} role="status" data-date-flash>{dateFlash}</span>}
        </div>
      </section>
    </div>
    </>
  );
}

/* ------------------------------ case pictures ----------------------------- */

const PICTURE_TYPES = ["image/png", "image/jpeg", "image/webp"];
const PICTURE_MAX = 5 * 1024 * 1024;

/* The picture as the case will show it: cropped to 3:2 around its centre, at
   most 1200 × 800, and redrawn in the browser, so nothing written alongside
   it (a location, the device, dates) is sent at all. */
async function preparePicture(file, t) {
  if (!PICTURE_TYPES.includes(file.type)) throw new Error(t.picType);
  if (file.size > PICTURE_MAX) throw new Error(t.picTooBig);
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error(t.picUnreadable); }
  const width = Math.min(1200, Math.floor(Math.min(bitmap.width, bitmap.height * 1.5)));
  const height = Math.round(width / 1.5);
  if (width < 300 || height < 200) {
    bitmap.close?.();
    throw new Error(t.picTooSmall);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const scale = Math.max(width / bitmap.width, height / bitmap.height);
  const w = bitmap.width * scale, h = bitmap.height * scale;
  canvas.getContext("2d").drawImage(bitmap, (width - w) / 2, (height - h) / 2, w, h);
  bitmap.close?.();
  const encode = (type, quality) => new Promise((done) => canvas.toBlob(done, type, quality));
  let blob = await encode("image/webp", 0.86);
  // A browser that cannot write WebP hands back a PNG instead; a JPEG is smaller.
  if (!blob || blob.type !== "image/webp") blob = await encode("image/jpeg", 0.88);
  if (!blob) throw new Error(t.picUnreadable);
  return blob;
}

const pictureName = (key, blob) => `${key}.${blob.type === "image/webp" ? "webp" : "jpg"}`;

function CasePicture({ t, caseKey, info, canWrite, offline, reload }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const pick = React.useRef(null);
  useEffect(() => { setNote(null); }, [caseKey]);

  const choose = async (file) => {
    if (!file) return;
    if (offline) { setNote({ ok: false, text: t.notSaved }); return; }
    setBusy(true);
    setNote({ ok: true, text: t.picWorking });
    try {
      const blob = await preparePicture(file, t);
      await admin.setCaseImage(caseKey, blob, pictureName(caseKey, blob));
      setNote({ ok: true, text: t.picDone });
      reload();
    } catch (e) {
      setNote({ ok: false, text: e.message });
    } finally {
      setBusy(false);
      if (pick.current) pick.current.value = "";
    }
  };

  const remove = async () => {
    if (offline) { setNote({ ok: false, text: t.notSaved }); return; }
    setBusy(true);
    try {
      await admin.removeCaseImage(caseKey);
      setNote({ ok: true, text: t.picRemoved });
      reload();
    } catch (e) {
      setNote({ ok: false, text: e.message });
    } finally { setBusy(false); }
  };

  return (
    <div data-panel="case-picture" data-source={info?.source ?? "none"}>
      <div style={S.blockLabel}>{t.picHead}</div>
      <div style={S.picRow}>
        <div style={S.picFrame}>
          {info ? (
            <img src={admin.caseImageUrl(caseKey, info.version)} alt="" style={S.picImg} />
          ) : (
            <span style={S.picEmpty}>{t.picNone}</span>
          )}
        </div>
        <div style={S.picSide}>
          {info && (
            <div style={S.picSource}>{info.source === "upload" ? t.picUploaded : t.picBank}</div>
          )}
          {info?.source === "upload" && info.bank && <p style={S.hint}>{t.picBankBack}</p>}
          {canWrite && (
            <div style={S.picActions}>
              <label style={{ ...S.fileLabel, ...(busy ? S.disabled : null) }} data-file>
                <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => choose(e.target.files?.[0])} style={S.fileInput}
                  disabled={busy} data-field="case-picture" />
                {info ? t.picReplace : t.picUpload}
              </label>
              {info?.source === "upload" && (
                <button onClick={remove} disabled={busy} style={S.smallGhost}
                  data-action="picture-remove">{t.picRemove}</button>
              )}
            </div>
          )}
          {canWrite && <p style={S.hint}>{t.picHint}</p>}
          {note && (
            <p style={{ ...S.hint, color: note.ok ? GOOD : ACCENT }} role="status">{note.text}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* Pictures for many cases at once, each going to the case its file is named
   after. */
function BulkPictures({ t, live, offline, reload }) {
  const [state, setState] = useState(null);
  const [busy, setBusy] = useState(false);
  const pick = React.useRef(null);
  const keys = useMemo(() => new Map(
    [...live.cases.map((c) => c.key), ...live.unregistered].map((k) => [k.toLowerCase(), k])),
  [live.cases, live.unregistered]);

  const go = async (files) => {
    if (!files.length) return;
    if (offline) { setState({ note: t.notSaved }); return; }
    const matched = [], unmatched = [];
    for (const f of files) {
      const key = keys.get(f.name.replace(/\.[^.]+$/, "").trim().toLowerCase());
      if (key) matched.push({ f, key }); else unmatched.push(f.name);
    }
    const failed = [];
    let done = 0;
    setBusy(true);
    setState({ n: matched.length, done, failed, unmatched });
    for (const { f, key } of matched) {
      try {
        const blob = await preparePicture(f, t);
        await admin.setCaseImage(key, blob, pictureName(key, blob));
        done += 1;
      } catch (e) {
        failed.push({ name: f.name, why: e.message });
      }
      setState({ n: matched.length, done, failed: [...failed], unmatched });
    }
    setBusy(false);
    if (pick.current) pick.current.value = "";
    if (done) reload();
  };

  return (
    <section style={S.card} data-panel="bulk-pictures">
      <div style={S.cardHead}>{t.bulkHead}</div>
      <p style={S.note}>{t.bulkWhat}</p>
      <div style={S.fileRow}>
        <label style={{ ...S.fileLabel, ...(busy ? S.disabled : null) }} data-file>
          <input ref={pick} type="file" multiple accept="image/png,image/jpeg,image/webp"
            onChange={(e) => go([...e.target.files])} style={S.fileInput} disabled={busy}
            data-field="bulk-pictures" />
          {t.bulkChoose}
        </label>
        {state?.n != null && (
          <span style={{ ...S.fileNames, color: busy ? MUTED : GOOD }} role="status"
            data-bulk-done={busy ? undefined : state.done}>
            {busy ? t.bulkProgress.replace("{done}", state.done).replace("{n}", state.n)
                  : plural(t, "bulkDone", state.done).replace("{n}", state.done)}
          </span>
        )}
      </div>
      <p style={S.hint}>{t.picHint}</p>
      {state?.unmatched?.length > 0 && (
        <div style={{ marginTop: 10 }} data-panel="bulk-unmatched">
          <p style={S.hintStrong}>{t.bulkUnmatched} ({state.unmatched.length})</p>
          <div style={S.unregList}>
            {state.unmatched.map((name) => <div key={name} style={S.mono}>{name}</div>)}
          </div>
        </div>
      )}
      {state?.failed?.length > 0 && (
        <div style={{ marginTop: 10 }} data-panel="bulk-failed">
          <p style={S.hintStrong}>{t.bulkFailed} ({state.failed.length})</p>
          <ul style={S.problemList}>
            {state.failed.map((x) => <li key={x.name}><span style={S.mono}>{x.name}</span>: {x.why}</li>)}
          </ul>
        </div>
      )}
      {state?.note && <p style={S.hint}>{state.note}</p>}
    </section>
  );
}

/* ------------------------------ announcements ----------------------------- */

const SAMPLE_NEWS = [
  { id: 2, title: "Bahar dönemi vakaları açıldı",
    body: "Yedi alanda yeni vakalar listede. İlk haftanın vakası pazartesi açılıyor.",
    link: null, audience: "public", state: "live",
    starts_at: "2026-10-12T09:00:00+03:00", ends_at: null },
  { id: 1, title: "Kampüs haritası güncellendi",
    body: "Birimlerin katılım oranları artık haftalık gösteriliyor.",
    link: "https://www.sdu.edu.tr", audience: "members", state: "ended",
    starts_at: "2026-09-20T09:00:00+03:00", ends_at: "2026-10-01T00:00:00+03:00" },
];

const NEWS_LIMITS = { title: 120, body: 600 };
const EMPTY_NEWS = { id: null, title: "", body: "", title_en: "", body_en: "", link: "",
                     audience: "public", place: "", event: "", starts: "", ends: "" };
const NEWS_TONE = { live: GOOD, scheduled: WARN, ended: MUTED };

/* A moment as a datetime-local field holds it: the browser's own time. */
function localInput(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
    + `T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fullDay(iso, lang) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? ""
    : d.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-GB",
                           { day: "numeric", month: "long", year: "numeric" });
}

function newsWhen(t, lang, item) {
  const from = fullDay(item.starts_at, lang);
  return item.ends_at
    ? t.newsFromTo.replace("{from}", from).replace("{to}", fullDay(item.ends_at, lang))
    : t.newsOpenEnd.replace("{from}", from);
}

/* The places on the campus map an event can be set in, named in the language
   on screen. */
function usePlaces(offline) {
  const [places, setPlaces] = useState([]);
  useEffect(() => {
    if (offline) return undefined;
    let stop = false;
    fetch(`${API}/map/places`, { credentials: "include", headers: langHeaders() })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (!stop && d?.places) setPlaces(d.places); })
      .catch(() => {});
    return () => { stop = true; };
  }, [offline]);
  return places;
}

function eventTime(iso, lang) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? ""
    : d.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB",
                       { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

function Announcements({ t, lang, narrow, live, offline }) {
  const canWrite = live.who.can_write;
  const places = usePlaces(offline);
  const placeName = (key) => places.find((p) => p.place === key)?.name ?? key;
  const [list, setList] = useState(null);
  const [form, setForm] = useState(EMPTY_NEWS);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [error, setError] = useState(null);
  const [asking, setAsking] = useState(null);

  const load = React.useCallback(async () => {
    if (offline) { setList(SAMPLE_NEWS); return; }
    try { setList((await admin.announcements()).announcements); }
    catch (e) { setError(e.message); setList([]); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setFlash(null); };
  // The English version is optional, but its title and text come together.
  const enTitle = form.title_en.trim(), enBody = form.body_en.trim();
  const enHalf = Boolean(enTitle) !== Boolean(enBody);
  const enOk = !enTitle && !enBody
    || (enTitle.length >= 3 && enBody.length > 0
        && form.title_en.length <= NEWS_LIMITS.title && form.body_en.length <= NEWS_LIMITS.body);
  const ready = form.title.trim().length >= 3 && form.body.trim().length > 0
    && form.title.length <= NEWS_LIMITS.title && form.body.length <= NEWS_LIMITS.body && enOk;

  const save = async () => {
    if (offline) { setFlash({ ok: false, text: t.notSaved }); return; }
    setBusy(true); setError(null); setFlash(null);
    const body = {
      title: form.title, body: form.body, link: form.link.trim() || null,
      title_en: enTitle ? form.title_en : null, body_en: enBody ? form.body_en : null,
      audience: form.audience,
      starts_at: form.starts ? new Date(form.starts).toISOString() : null,
      ends_at: form.ends ? new Date(form.ends).toISOString() : null,
      place: form.place || null,
      event_at: form.place && form.event ? new Date(form.event).toISOString() : null,
    };
    try {
      if (form.id) await admin.editAnnouncement(form.id, body);
      else await admin.addAnnouncement(body);
      setFlash({ ok: true, text: form.id ? t.newsUpdated : t.newsAdded });
      setForm(EMPTY_NEWS);
      load();
    } catch (e) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (offline) { setFlash({ ok: false, text: t.notSaved }); setAsking(null); return; }
    setBusy(true); setError(null);
    try {
      await admin.removeAnnouncement(id);
      setFlash({ ok: true, text: t.newsDeleted });
      if (form.id === id) setForm(EMPTY_NEWS);
      load();
    } catch (e) {
      setError(e.message);
    } finally { setBusy(false); setAsking(null); }
  };

  const edit = (item) => {
    setForm({ id: item.id, title: item.title, body: item.body, link: item.link ?? "",
              title_en: item.title_en ?? "", body_en: item.body_en ?? "",
              audience: item.audience, starts: localInput(item.starts_at),
              ends: localInput(item.ends_at), place: item.place ?? "",
              event: localInput(item.event_at) });
    setFlash(null); setError(null);
  };

  const preview = {
    title: form.title.trim() || t.newsTitle, body: form.body.trim() || t.newsBody,
    link: form.link.trim(), starts_at: form.starts ? new Date(form.starts).toISOString()
                                                   : new Date().toISOString(),
  };

  return (
    <div style={{ ...S.split, gridTemplateColumns: narrow ? "1fr" : "minmax(0, 1fr) minmax(0, 1fr)" }}>
      {canWrite ? (
        <section style={S.card} data-panel="news-form">
          <div style={S.cardHead}>{form.id ? t.newsEdit : t.newsNew}</div>
          <label style={S.newsField}>
            <span style={S.fieldCap}>{t.newsTitle}</span>
            <input value={form.title} onChange={(e) => set({ title: e.target.value })}
              maxLength={NEWS_LIMITS.title + 20} style={{ ...S.input, width: "100%" }}
              data-field="news-title" />
            <span style={S.newsCount}>
              {t.newsChars.replace("{n}", form.title.length).replace("{max}", NEWS_LIMITS.title)}
            </span>
          </label>
          <label style={S.newsField}>
            <span style={S.fieldCap}>{t.newsBody}</span>
            <textarea value={form.body} onChange={(e) => set({ body: e.target.value })}
              rows={5} style={{ ...S.textarea, minHeight: 110 }} data-field="news-body" />
            <span style={S.newsCount}>
              {t.newsBodyHint} {t.newsChars.replace("{n}", form.body.length)
                .replace("{max}", NEWS_LIMITS.body)}
            </span>
          </label>
          <div style={S.newsEnglish} data-panel="news-english">
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.newsTitleEn}</span>
              <input value={form.title_en} onChange={(e) => set({ title_en: e.target.value })}
                maxLength={NEWS_LIMITS.title + 20} style={{ ...S.input, width: "100%" }}
                lang="en" data-field="news-title-en" />
              <span style={S.newsCount}>
                {t.newsChars.replace("{n}", form.title_en.length).replace("{max}", NEWS_LIMITS.title)}
              </span>
            </label>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.newsBodyEn}</span>
              <textarea value={form.body_en} onChange={(e) => set({ body_en: e.target.value })}
                rows={4} style={{ ...S.textarea, minHeight: 90 }} lang="en"
                data-field="news-body-en" />
              <span style={S.newsCount}>
                {t.newsChars.replace("{n}", form.body_en.length).replace("{max}", NEWS_LIMITS.body)}
              </span>
            </label>
            <p style={{ ...S.newsCount, margin: 0 }}>{t.newsEnHint}</p>
            {enHalf && (
              <p style={{ ...S.errline, margin: "6px 0 0" }} role="status" data-news-en-half>
                {t.newsEnHalf}
              </p>
            )}
          </div>
          <label style={S.newsField}>
            <span style={S.fieldCap}>{t.newsLink}</span>
            <input value={form.link} onChange={(e) => set({ link: e.target.value })}
              type="url" inputMode="url" placeholder="https://"
              style={{ ...S.input, width: "100%", fontFamily: MONO, fontSize: 13 }}
              data-field="news-link" />
            <span style={S.newsCount}>{t.newsLinkHint}</span>
          </label>
          <label style={S.newsField}>
            <span style={S.fieldCap}>{t.newsAudience}</span>
            <select value={form.audience} onChange={(e) => set({ audience: e.target.value })}
              style={{ ...S.select, marginTop: 0 }} data-field="news-audience">
              {["public", "members", "student", "staff"].map((a) => (
                <option key={a} value={a}>{t.newsAudiences[a]}</option>
              ))}
            </select>
          </label>
          <div style={S.newsDates}>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.newsStart}</span>
              <input type="datetime-local" value={form.starts}
                onChange={(e) => set({ starts: e.target.value })}
                style={{ ...S.input, width: "100%", minWidth: 0 }} data-field="news-starts" />
              <span style={S.newsCount}>{t.newsStartHint}</span>
            </label>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.newsEnd}</span>
              <input type="datetime-local" value={form.ends}
                onChange={(e) => set({ ends: e.target.value })}
                style={{ ...S.input, width: "100%", minWidth: 0 }} data-field="news-ends" />
              <span style={S.newsCount}>{t.newsEndHint}</span>
            </label>
          </div>
          <div style={S.newsDates}>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.newsPlace}</span>
              <select value={form.place} onChange={(e) => set({ place: e.target.value })}
                style={{ ...S.select, marginTop: 0 }} data-field="news-place">
                <option value="">{t.newsPlaceNone}</option>
                {form.place && !places.some((p) => p.place === form.place) && (
                  <option value={form.place}>{form.place}</option>
                )}
                {places.map((p) => (
                  <option key={p.place} value={p.place}>
                    {/^\d+$/.test(p.place) ? `${p.place}. ${p.name}` : p.name}
                  </option>
                ))}
              </select>
              <span style={S.newsCount}>{t.newsPlaceHint}</span>
            </label>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.newsEvent}</span>
              <input type="datetime-local" value={form.event} disabled={!form.place}
                onChange={(e) => set({ event: e.target.value })}
                style={{ ...S.input, width: "100%", minWidth: 0 }} data-field="news-event" />
              <span style={S.newsCount}>{t.newsEventHint}</span>
            </label>
          </div>

          <div style={S.blockLabel}>{t.newsPreview}</div>
          <div style={S.newsPreview} data-panel="news-preview">
            <div style={S.newsPreviewTitle} data-user-content>{preview.title}</div>
            <div style={S.newsPreviewDate}>{fullDay(preview.starts_at, lang)}</div>
            {form.place && (
              <div style={S.newsPreviewDate} data-preview-place={form.place}>
                📍 {placeName(form.place)}{form.event ? ` · ${eventTime(form.event, lang)}` : ""}
              </div>
            )}
            <p style={S.newsPreviewBody} data-user-content>{preview.body}</p>
            {/^https:\/\/\S+$/i.test(preview.link) && (
              <span style={S.newsPreviewLink}>{preview.link}</span>
            )}
          </div>
          {enTitle && enBody && (
            <>
              <div style={S.blockLabel}>{t.newsPreviewEn}</div>
              <div style={S.newsPreview} data-panel="news-preview-en" lang="en">
                <div style={S.newsPreviewTitle} data-user-content>{enTitle}</div>
                <div style={S.newsPreviewDate}>{fullDay(preview.starts_at, "en")}</div>
                <p style={S.newsPreviewBody} data-user-content>{enBody}</p>
              </div>
            </>
          )}

          {error && <div style={{ ...S.errline, margin: "12px 0 0" }} role="alert">{error}</div>}
          <div style={S.actions}>
            <button onClick={save} disabled={!ready || busy} data-action="news-save"
              style={{ ...S.primary, ...(!ready || busy ? S.disabled : null) }}>
              {busy ? "…" : form.id ? t.newsSave : t.newsPublish}
            </button>
            {form.id && (
              <button onClick={() => { setForm(EMPTY_NEWS); setError(null); }} style={S.ghost}>
                {t.newsCancel}
              </button>
            )}
            {flash && (
              <span style={{ ...S.flash, color: flash.ok ? GOOD : ACCENT }} role="status">
                {flash.text}
              </span>
            )}
          </div>
        </section>
      ) : (
        <section style={S.card} data-readonly>
          <p style={S.note}>{t.newsReadOnly}</p>
        </section>
      )}

      <section style={S.card} data-panel="news-list">
        <div style={S.cardHead}>{t.newsList}</div>
        {list === null && <p style={S.hint}>…</p>}
        {list?.length === 0 && <p style={S.hint}>{t.newsNone}</p>}
        <div style={S.list}>
          {(list ?? []).map((item) => (
            <div key={item.id} style={S.newsRow} data-announcement={item.id}
              data-state={item.state}>
              <div style={S.rowTop}>
                <span style={S.newsRowTitle} data-user-content>{item.title}</span>
                <span style={{ ...S.pill, color: inkOf(NEWS_TONE[item.state]), borderColor: NEWS_TONE[item.state] }}>
                  {t.newsStates[item.state] ?? item.state}
                </span>
              </div>
              <div style={S.newsRowMeta}>
                {t.newsAudienceShort[item.audience] ?? item.audience} · {newsWhen(t, lang, item)}
              </div>
              {item.place && (
                <div style={S.newsRowMeta} data-news-place={item.place}>
                  📍 {placeName(item.place)}{item.event_at ? ` · ${eventTime(item.event_at, lang)}` : ""}
                </div>
              )}
              <p style={S.newsRowBody} data-user-content>{item.body}</p>
              {item.title_en && (
                <div style={S.newsRowMeta} data-news-english lang="en">
                  {t.newsHasEn}: <span data-user-content>{item.title_en}</span>
                </div>
              )}
              {canWrite && (asking === item.id ? (
                <div style={S.confirm}>
                  <p style={S.confirmBody}>{t.newsDeleteAsk}</p>
                  <div style={S.actions}>
                    <button onClick={() => remove(item.id)} disabled={busy} style={S.smallPrimary}
                      data-action="news-delete-yes">{t.newsDeleteYes}</button>
                    <button onClick={() => setAsking(null)} style={S.smallGhost}>{t.cancel}</button>
                  </div>
                </div>
              ) : (
                <div style={S.reviewActions}>
                  <button onClick={() => edit(item)} style={S.smallGhost}
                    data-action="news-edit">{t.newsEditBtn}</button>
                  <button onClick={() => setAsking(item.id)} style={S.smallGhost}
                    data-action="news-delete">{t.newsDelete}</button>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ---------------------------- special openings ----------------------------- */

/* A window that greets people as they open the platform, for a special day or
   a matter everyone should know about: written here with its animation, its
   picture, who sees it and how often, previewed as people will see it, and
   counted as they see it. */

const OPENING_KIT = openingKit(React);
const OPENING_LIMITS = { title: 120, body: 1200, button: 40, alt: 200 };
const OPENING_ROLES = ["student", "academic", "admin_staff"];
const OPENING_TONE = { live: GOOD, scheduled: WARN, ended: MUTED, off: MUTED };
const EMPTY_OPENING = {
  id: null, title_tr: "", body_tr: "", title_en: "", body_en: "", animation: "confetti",
  palette: "festive", image: null, image_alt_tr: "", image_alt_en: "", button_tr: "",
  button_en: "", link: "", audience: "everyone", roles: [...OPENING_ROLES], unit_ids: [],
  people: [], repeat: "once", must_confirm: false, starts: "", ends: "", active: true,
};

const SAMPLE_OPENINGS = [
  { id: 2, title_tr: "Planlı bakım: 20 Aralık 02.00–04.00",
    body_tr: "Platform 20 Aralık Cumartesi 02.00 ile 04.00 arasında bakımda olacak. Bu saatlerde vaka çözülemez; yarım kalan vakalar kaldığı yerden sürer.",
    title_en: "Planned maintenance: 20 December 02:00–04:00",
    body_en: "The platform is down for maintenance on Saturday 20 December from 02:00 to 04:00. Cases cannot be solved then; a case left half done goes on where it stopped.",
    animation: "alert", palette: "festive", image: null, image_alt_tr: null, image_alt_en: null,
    button_tr: null, button_en: null, link: null, audience: "signed_in", roles: [], unit_ids: [],
    people_count: 0, repeat: "once", must_confirm: true, starts_at: "2026-12-15T09:00:00+03:00",
    ends_at: "2026-12-20T04:00:00+03:00", active: true, state: "live", seen: 214, confirmed: 188,
    visitor_views: 0, views: 260 },
  { id: 1, title_tr: "Cumhuriyetimizin 103. yılı kutlu olsun!",
    body_tr: "Cumhuriyetimizin kurucusu Gazi Mustafa Kemal Atatürk'ü ve silah arkadaşlarını saygı, minnet ve özlemle anarız.",
    title_en: "Happy 103rd anniversary of the Republic!",
    body_en: "We remember with respect, gratitude and longing Gazi Mustafa Kemal Atatürk, the founder of our Republic, and his comrades in arms.",
    animation: "fireworks", palette: "flag", image: null, image_alt_tr: null, image_alt_en: null,
    button_tr: null, button_en: null, link: null, audience: "everyone", roles: [], unit_ids: [],
    people_count: 0, repeat: "once", must_confirm: false, starts_at: "2026-10-29T00:00:00+03:00",
    ends_at: "2026-10-30T00:00:00+03:00", active: true, state: "ended", seen: 812, confirmed: 0,
    visitor_views: 1460, views: 2290 },
];

function openingForm(item, people = []) {
  return {
    id: item.id, title_tr: item.title_tr ?? "", body_tr: item.body_tr ?? "",
    title_en: item.title_en ?? "", body_en: item.body_en ?? "", animation: item.animation,
    palette: item.palette, image: item.image ?? null, image_alt_tr: item.image_alt_tr ?? "",
    image_alt_en: item.image_alt_en ?? "", button_tr: item.button_tr ?? "",
    button_en: item.button_en ?? "", link: item.link ?? "", audience: item.audience,
    roles: item.roles?.length ? item.roles : [...OPENING_ROLES], unit_ids: item.unit_ids ?? [],
    people: people.map(mailBrief), repeat: item.repeat, must_confirm: item.must_confirm,
    starts: localInput(item.starts_at), ends: localInput(item.ends_at), active: item.active,
  };
}

function openingBody(form) {
  const blank = (v) => (v.trim() ? v : null);
  return {
    title_tr: form.title_tr, body_tr: form.body_tr, title_en: blank(form.title_en),
    body_en: blank(form.body_en), animation: form.animation, palette: form.palette,
    image_alt_tr: blank(form.image_alt_tr), image_alt_en: blank(form.image_alt_en),
    button_tr: blank(form.button_tr), button_en: blank(form.button_en), link: blank(form.link),
    audience: form.audience, roles: form.audience === "groups" ? form.roles : [],
    unit_ids: form.audience === "groups" ? form.unit_ids : [],
    person_ids: form.audience === "people" ? form.people.map((x) => x.person_id) : [],
    repeat: form.repeat, must_confirm: form.must_confirm,
    starts_at: form.starts ? new Date(form.starts).toISOString() : null,
    ends_at: form.ends ? new Date(form.ends).toISOString() : null, active: form.active,
  };
}

/* The picture as the opening shows it: at most 1200 pixels on its longer side,
   redrawn in the browser, so nothing written alongside the original (a
   location, the device, dates) is sent. */
async function prepareOpeningPicture(file, t) {
  if (!PICTURE_TYPES.includes(file.type)) throw new Error(t.picType);
  if (file.size > PICTURE_MAX) throw new Error(t.picTooBig);
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error(t.picUnreadable); }
  const scale = Math.min(1, 1200 / Math.max(bitmap.width, bitmap.height));
  const width = Math.round(bitmap.width * scale), height = Math.round(bitmap.height * scale);
  if (Math.min(width, height) < 96) {
    bitmap.close?.();
    throw new Error(t.awPicTooSmall);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d").drawImage(bitmap, 0, 0, width, height);
  bitmap.close?.();
  const encode = (type, quality) => new Promise((done) => canvas.toBlob(done, type, quality));
  // WebP keeps a transparent background; a browser that cannot write it gets PNG.
  let blob = await encode("image/webp", 0.9);
  if (!blob || blob.type !== "image/webp") blob = await encode("image/png");
  if (!blob) throw new Error(t.picUnreadable);
  return blob;
}

/* Who an opening is for, in a few words. */
function openingAudience(t, item) {
  if (item.audience === "groups") {
    const roles = (item.roles ?? []).map((r) => t.mail.role[r] ?? r).join(", ");
    const units = item.unit_ids?.length
      ? t.opUnitsShort.replace("{n}", item.unit_ids.length) : t.opAllUnits;
    return `${roles} · ${units}`;
  }
  if (item.audience === "people") {
    return plural(t.opAudienceShort, "people", item.people_count ?? 0)
      .replace("{n}", item.people_count ?? 0);
  }
  return t.opAudienceShort[item.audience] ?? item.audience;
}

function openingWhen(t, lang, item) {
  const from = eventTime(item.starts_at, lang);
  return item.ends_at
    ? t.opFromTo.replace("{from}", from).replace("{to}", eventTime(item.ends_at, lang))
    : t.opOpenEnd.replace("{from}", from);
}

function OpeningsTab({ t, lang, narrow, live, offline }) {
  const canWrite = live.who.can_write;
  const [list, setList] = useState(null);
  const [form, setForm] = useState(EMPTY_OPENING);
  // A picture chosen but not sent yet ({ blob, url }), or "remove".
  const [pending, setPending] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [error, setError] = useState(null);
  const [listNote, setListNote] = useState(null);
  const [asking, setAsking] = useState(null);
  const [unitFind, setUnitFind] = useState("");
  const [reach, setReach] = useState(null);
  const [previewLang, setPreviewLang] = useState(lang === "en" ? "en" : "tr");
  const [full, setFull] = useState(null);
  const pick = React.useRef(null);
  const formRef = React.useRef(null);

  const load = React.useCallback(async () => {
    if (offline) { setList(SAMPLE_OPENINGS); return; }
    try { setList((await admin.openings()).openings); }
    catch (e) { setListNote({ ok: false, text: e.message }); setList([]); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setFlash(null); setError(null); };
  const toggle = (xs, v) => (xs.includes(v) ? xs.filter((x) => x !== v) : [...xs, v]);
  const audience = {
    audience: form.audience, roles: form.audience === "groups" ? form.roles : [],
    unit_ids: form.audience === "groups" ? form.unit_ids : [],
    person_ids: form.audience === "people" ? form.people.map((x) => x.person_id) : [],
  };
  const audienceKey = JSON.stringify(audience);
  const audienceOk = form.audience === "groups" ? form.roles.length > 0
    : form.audience === "people" ? form.people.length > 0 : true;

  // How many it reaches, asked again a moment after the choice changes.
  useEffect(() => {
    if (!canWrite || !audienceOk) { setReach(null); return undefined; }
    if (offline) {
      setReach({ count: form.audience === "people" ? form.people.length : 412,
                 visitors: form.audience === "everyone" });
      return undefined;
    }
    let stop = false;
    const id = setTimeout(() => {
      admin.openingReach(JSON.parse(audienceKey))
        .then((r) => { if (!stop) setReach(r); })
        .catch(() => { if (!stop) setReach(null); });
    }, 350);
    return () => { stop = true; clearTimeout(id); };
  }, [audienceKey, audienceOk, canWrite, offline]);

  const enHalf = Boolean(form.body_en.trim()) && !form.title_en.trim();
  const linkOk = !form.link.trim() || /^(https:\/\/\S+|#[a-z0-9][a-z0-9/_-]*)$/i.test(form.link.trim());
  const buttonOk = form.link.trim() ? Boolean(form.button_tr.trim()) : !form.button_tr.trim() && !form.button_en.trim();
  const ready = form.title_tr.trim().length > 0 && form.title_tr.length <= OPENING_LIMITS.title
    && form.body_tr.length <= OPENING_LIMITS.body && form.title_en.length <= OPENING_LIMITS.title
    && form.body_en.length <= OPENING_LIMITS.body && !enHalf && linkOk && buttonOk && audienceOk;

  const choose = async (file) => {
    if (!file) return;
    setError(null);
    try {
      const blob = await prepareOpeningPicture(file, t);
      setPending({ blob, url: await asDataUrl(blob) });
      setFlash(null);
    } catch (e) { setError(e.message); }
  };

  const fresh = () => {
    setForm(EMPTY_OPENING); setPending(null); setError(null); setUnitFind("");
  };

  const save = async () => {
    if (offline) { setFlash({ ok: false, text: t.notSaved }); return; }
    setBusy(true); setError(null); setFlash(null);
    let saved;
    try {
      saved = form.id ? await admin.editOpening(form.id, openingBody(form))
        : await admin.addOpening(openingBody(form));
    } catch (e) {
      setError(e.message); setBusy(false); return;
    }
    try {
      if (pending?.blob) {
        saved = { ...saved, ...(await admin.setOpeningImage(saved.id, pending.blob,
                                                            pictureName(`acilis-${saved.id}`, pending.blob))) };
      } else if (pending === "remove" && saved.image) {
        saved = { ...saved, ...(await admin.removeOpeningImage(saved.id)) };
      }
    } catch (e) {
      // The opening is kept; the picture waits to be tried again.
      setForm(openingForm(saved, saved.people ?? form.people));
      setError(e.message); setBusy(false); load(); return;
    }
    setFlash({ ok: true, text: form.id ? t.opSaved : t.opAdded });
    fresh();
    setBusy(false);
    load();
  };

  const edit = async (item) => {
    setFlash(null); setError(null); setPending(null); setUnitFind("");
    let people = [];
    if (!offline && item.audience === "people") {
      try { people = (await admin.opening(item.id)).people ?? []; }
      catch (e) { setError(e.message); }
    }
    setForm(openingForm(item, people));
    const box = formRef.current;
    if (box) window.scrollTo(0, Math.max(0, box.getBoundingClientRect().top + window.scrollY - 84));
  };

  const flip = async (item) => {
    if (offline) { setListNote({ ok: false, text: t.notSaved }); return; }
    setBusy(true); setListNote(null);
    try { await admin.switchOpening(item.id, !item.active); load(); }
    catch (e) { setListNote({ ok: false, text: e.message }); }
    finally { setBusy(false); }
  };

  const remove = async (id) => {
    if (offline) { setListNote({ ok: false, text: t.notSaved }); setAsking(null); return; }
    setBusy(true); setListNote(null);
    try {
      await admin.removeOpening(id);
      setListNote({ ok: true, text: t.opRemoved });
      if (form.id === id) fresh();
      load();
    } catch (e) { setListNote({ ok: false, text: e.message }); }
    finally { setBusy(false); setAsking(null); }
  };

  const imageOf = (item) => (item.image && item.id && !offline
    ? admin.openingImageUrl(item.id, item.image) : null);
  const shownImage = pending === "remove" ? null
    : pending?.url ?? (form.id ? imageOf(form) : null);
  const draft = {
    id: form.id ?? 0, title_tr: form.title_tr.trim() || t.opTitle, body_tr: form.body_tr,
    title_en: form.title_en.trim() || null, body_en: form.body_en.trim() ? form.body_en : null,
    animation: form.animation, palette: form.palette, image_alt_tr: form.image_alt_tr,
    image_alt_en: form.image_alt_en, button_tr: form.button_tr.trim() || null,
    button_en: form.button_en.trim() || null, link: linkOk ? form.link.trim() || null : null,
    must_confirm: form.must_confirm,
  };
  const units = (live.units ?? []).filter((u) => u.depth > 0 && !u.closed)
    .filter((u) => !unitFind.trim()
      || u.name.toLocaleLowerCase("tr").includes(unitFind.trim().toLocaleLowerCase("tr")));
  const chars = (n, max) => t.opChars.replace("{n}", n).replace("{max}", max);
  const coloured = OPENING_KIT.COLOURED.includes(form.animation);
  const people = { ...t.mail, peopleHint: t.opPeopleHint };

  const editor = canWrite ? (
    <section style={S.card} data-panel="opening-form" ref={formRef}>
      <div style={S.cardHead}>{form.id ? t.opEdit : t.opNew}</div>
      <p style={{ ...S.note, marginTop: 0 }}>{t.opLede}</p>
      {offline && <p style={{ ...S.note, marginTop: 0 }}>{t.opSample}</p>}

      <label style={S.newsField}>
        <span style={S.fieldCap}>{t.opTitle}</span>
        <input value={form.title_tr} onChange={(e) => set({ title_tr: e.target.value })}
          maxLength={OPENING_LIMITS.title + 20} style={{ ...S.input, width: "100%" }}
          data-field="opening-title" />
        <span style={S.newsCount}>{chars(form.title_tr.length, OPENING_LIMITS.title)}</span>
      </label>
      <label style={S.newsField}>
        <span style={S.fieldCap}>{t.opBody}</span>
        <textarea value={form.body_tr} onChange={(e) => set({ body_tr: e.target.value })}
          rows={4} style={{ ...S.textarea, minHeight: 96 }} data-field="opening-body" />
        <span style={S.newsCount}>
          {t.opBodyHint} {chars(form.body_tr.length, OPENING_LIMITS.body)}</span>
      </label>
      <div style={S.newsEnglish} data-panel="opening-english">
        <div style={S.fieldCap}>{t.opEnglish}</div>
        <label style={S.newsField}>
          <span style={S.newsCount}>{t.opTitleEn}</span>
          <input value={form.title_en} onChange={(e) => set({ title_en: e.target.value })}
            maxLength={OPENING_LIMITS.title + 20} style={{ ...S.input, width: "100%" }} lang="en"
            data-field="opening-title-en" />
        </label>
        <label style={S.newsField}>
          <span style={S.newsCount}>{t.opBodyEn}</span>
          <textarea value={form.body_en} onChange={(e) => set({ body_en: e.target.value })}
            rows={3} style={{ ...S.textarea, minHeight: 80 }} lang="en" data-field="opening-body-en" />
        </label>
        <p style={{ ...S.newsCount, margin: 0 }}>{t.opEnHint}</p>
      </div>

      <div style={OP.section}>
        <div style={S.fieldCap}>{t.opAnimation}</div>
        <div style={OP.anims} role="radiogroup" aria-label={t.opAnimation}>
          {OPENING_KIT.ANIMATIONS.map((a) => (
            <button key={a} type="button" role="radio" aria-checked={form.animation === a}
              data-animation-pick={a} onClick={() => set({ animation: a })}
              style={{ ...OP.anim, ...(form.animation === a ? OP.animOn : null) }}>
              <span style={OP.animName}>{t.opAnimations[a]}</span>
              <span style={OP.animHelp}>{t.opAnimationHelp[a]}</span>
            </button>
          ))}
        </div>
        {coloured && (
          <>
            <div style={{ ...S.fieldCap, marginTop: 10 }}>{t.opPalette}</div>
            <div style={OP.swatches} role="radiogroup" aria-label={t.opPalette}>
              {Object.keys(OPENING_KIT.PALETTES).map((k) => (
                <button key={k} type="button" role="radio" aria-checked={form.palette === k}
                  data-palette-pick={k} onClick={() => set({ palette: k })}
                  style={{ ...OP.swatch, ...(form.palette === k ? OP.swatchOn : null) }}>
                  <span style={OP.dots} aria-hidden="true">
                    {OPENING_KIT.PALETTES[k].slice(0, 4).map((c, i) => (
                      <span key={i} style={{ ...OP.dot, background: c, marginLeft: i ? -4 : 0 }} />
                    ))}
                  </span>
                  {t.opPalettes[k]}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      <div style={OP.section} data-panel="opening-image">
        <div style={S.fieldCap}>{t.opImage}</div>
        <p style={{ ...S.hint, marginTop: 2 }}>{t.opImageHint}</p>
        <div style={OP.picture}>
          {shownImage && <img src={shownImage} alt="" style={OP.thumb} data-opening-thumb />}
          <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp" hidden
            data-field="opening-image" onChange={(e) => { choose(e.target.files?.[0]); e.target.value = ""; }} />
          <button type="button" style={S.smallGhost} onClick={() => pick.current?.click()}
            data-action="opening-image-pick">{shownImage ? t.opImageChange : t.opImagePick}</button>
          {shownImage && (
            <button type="button" style={S.smallGhost} data-action="opening-image-remove"
              onClick={() => setPending(form.id && form.image ? "remove" : null)}>
              {t.opImageRemove}</button>
          )}
        </div>
        {pending?.blob && <p style={S.newsCount} data-image-waiting>{t.opImageWaiting}</p>}
        {pending === "remove" && <p style={S.newsCount} data-image-gone>{t.opImageGone}</p>}
        {shownImage && (
          <div style={{ ...S.formGrid, marginTop: 8 }}>
            <label style={S.formField}>
              <span style={S.newsCount}>{t.opAlt}</span>
              <input value={form.image_alt_tr} onChange={(e) => set({ image_alt_tr: e.target.value })}
                maxLength={OPENING_LIMITS.alt} style={S.formInput} data-field="opening-alt" />
            </label>
            <label style={S.formField}>
              <span style={S.newsCount}>{t.opAltEn}</span>
              <input value={form.image_alt_en} onChange={(e) => set({ image_alt_en: e.target.value })}
                maxLength={OPENING_LIMITS.alt} style={S.formInput} lang="en" data-field="opening-alt-en" />
            </label>
          </div>
        )}
        {shownImage && <p style={S.newsCount}>{t.opAltHint}</p>}
      </div>

      <div style={OP.section}>
        <div style={S.fieldCap}>{t.opButton}</div>
        <label style={S.newsField}>
          <span style={S.newsCount}>{t.opLink}</span>
          <input value={form.link} onChange={(e) => set({ link: e.target.value })}
            inputMode="url" placeholder="https://" spellCheck={false}
            style={{ ...S.input, width: "100%", fontFamily: MONO, fontSize: 13 }}
            data-field="opening-link" />
          <span style={S.newsCount}>{t.opLinkHint}</span>
        </label>
        <div style={S.formGrid}>
          <label style={S.formField}>
            <span style={S.newsCount}>{t.opButtonTr}</span>
            <input value={form.button_tr} onChange={(e) => set({ button_tr: e.target.value })}
              maxLength={OPENING_LIMITS.button} style={S.formInput} data-field="opening-button" />
          </label>
          <label style={S.formField}>
            <span style={S.newsCount}>{t.opButtonEn}</span>
            <input value={form.button_en} onChange={(e) => set({ button_en: e.target.value })}
              maxLength={OPENING_LIMITS.button} style={S.formInput} lang="en"
              data-field="opening-button-en" />
          </label>
        </div>
      </div>

      <div style={OP.section}>
        <div style={S.fieldCap}>{t.opAudience}</div>
        <div style={{ ...CA.choices, display: "grid", gap: 6, marginTop: 6 }} role="radiogroup"
          aria-label={t.opAudience}>
          {["everyone", "signed_in", "groups", "people"].map((k) => (
            <label key={k} style={CA.choice}>
              <input type="radio" name="opening-audience" checked={form.audience === k}
                onChange={() => set({ audience: k })} data-field={`opening-audience-${k}`} />
              {t.opAudiences[k]}
            </label>
          ))}
        </div>
        {form.audience === "groups" && (
          <>
            <div style={S.newsField}>
              <span style={S.newsCount}>{t.opRoles}</span>
              <div style={CA.choices}>
                {OPENING_ROLES.map((r) => (
                  <label key={r} style={CA.choice}>
                    <input type="checkbox" checked={form.roles.includes(r)}
                      data-field={`opening-role-${r}`}
                      onChange={() => set({ roles: toggle(form.roles, r) })} />
                    {t.mail.role[r]}
                  </label>
                ))}
              </div>
            </div>
            <div style={S.newsField}>
              <span style={S.newsCount}>{t.opUnits}</span>
              <p style={{ ...S.hint, marginTop: 0 }}>{t.opUnitsHint}</p>
              <input value={unitFind} onChange={(e) => setUnitFind(e.target.value)}
                placeholder={t.mail.unitFind} style={{ ...S.input, width: "100%" }}
                data-field="opening-unit-find" />
              <div style={CA.pickList} data-list="opening-units">
                {units.map((u) => (
                  <label key={u.id} style={{ ...CA.pick, paddingLeft: 6 + (u.depth - 1) * 16 }}
                    data-unit={u.id}>
                    <input type="checkbox" checked={form.unit_ids.includes(u.id)}
                      onChange={() => set({ unit_ids: toggle(form.unit_ids, u.id) })} />
                    {u.name}
                  </label>
                ))}
              </div>
            </div>
          </>
        )}
        {form.audience === "people" && (
          <MailPeople t={t} m={people} lang={lang} live={live} offline={offline}
            people={form.people} onPeople={(chosen) => set({ people: chosen })}
            takeAll={false} mailMarks={false} />
        )}
        {audienceOk && reach && (
          <p style={S.mailReach} role="status" data-opening-reach={reach.count}>
            {reach.count === 0 ? t.opReachNone
              : plural(t, "opReach", reach.count).replace("{n}", reach.count)}
            {reach.visitors && <> {t.opReachVisitors}</>}
          </p>
        )}
      </div>

      <div style={OP.section}>
        <div style={S.fieldCap}>{t.opRepeat}</div>
        <div style={{ ...CA.choices, marginTop: 6 }} role="radiogroup" aria-label={t.opRepeat}>
          {["once", "daily", "every_visit"].map((k) => (
            <label key={k} style={{ ...CA.choice, ...(form.must_confirm ? { opacity: 0.55 } : null) }}>
              <input type="radio" name="opening-repeat" checked={form.repeat === k}
                disabled={form.must_confirm} onChange={() => set({ repeat: k })}
                data-field={`opening-repeat-${k}`} />
              {t.opRepeats[k]}
            </label>
          ))}
        </div>
        <label style={{ ...CA.choice, marginTop: 10 }}>
          <input type="checkbox" checked={form.must_confirm} data-field="opening-confirm"
            onChange={(e) => set({ must_confirm: e.target.checked })} />
          {t.opConfirm}
        </label>
        <p style={{ ...S.hint, marginTop: 4 }}>{t.opConfirmHint}</p>
      </div>

      <div style={OP.section}>
        <div style={S.fieldCap}>{t.opWhen}</div>
        <div style={S.newsDates}>
          <label style={S.newsField}>
            <span style={S.newsCount}>{t.opStart}</span>
            <input type="datetime-local" value={form.starts} onChange={(e) => set({ starts: e.target.value })}
              style={{ ...S.input, width: "100%", minWidth: 0 }} data-field="opening-starts" />
          </label>
          <label style={S.newsField}>
            <span style={S.newsCount}>{t.opEnd}</span>
            <input type="datetime-local" value={form.ends} onChange={(e) => set({ ends: e.target.value })}
              style={{ ...S.input, width: "100%", minWidth: 0 }} data-field="opening-ends" />
          </label>
        </div>
        <p style={{ ...S.hint, marginTop: 0 }}>{t.opWhenHint}</p>
        <label style={{ ...CA.choice, marginTop: 6 }}>
          <input type="checkbox" checked={form.active} data-field="opening-active"
            onChange={(e) => set({ active: e.target.checked })} />
          {t.opActive}
        </label>
        <p style={{ ...S.hint, marginTop: 4 }}>{t.opActiveHint}</p>
      </div>

      {error && <div style={{ ...S.errline, margin: "12px 0 0" }} role="alert" data-opening-error>{error}</div>}
      <div style={S.actions}>
        <button onClick={save} disabled={!ready || busy} data-action="opening-save"
          style={{ ...S.primary, ...(!ready || busy ? S.disabled : null) }}>
          {busy ? "…" : t.opSave}</button>
        <button type="button" onClick={() => setFull({ item: draft, image: shownImage, lang: previewLang })}
          style={S.ghost} data-action="opening-preview">{t.opPreview}</button>
        {form.id && (
          <button type="button" onClick={fresh} style={S.ghost} data-action="opening-cancel">
            {t.opCancel}</button>
        )}
        {flash && (
          <span style={{ ...S.flash, color: flash.ok ? GOOD : ACCENT }} role="status">{flash.text}</span>
        )}
      </div>
    </section>
  ) : (
    <section style={S.card} data-readonly="openings">
      <div style={S.cardHead}>{t.opHead}</div>
      <p style={S.note}>{t.opLede}</p>
      <p style={S.hint}>{t.opReadOnly}</p>
    </section>
  );

  return (
    <div style={{ ...S.split, gridTemplateColumns: narrow ? "1fr" : "minmax(0, 1fr) minmax(0, 1fr)",
                  alignItems: "start" }}>
      {editor}
      <div style={S.stack}>
        {canWrite && (
          <section style={S.card} data-panel="opening-live">
            <div style={S.rowTop}>
              <div style={{ ...S.cardHead, marginBottom: 0 }}>{t.opPreviewHead}</div>
              <div style={S.chips}>
                {["tr", "en"].map((l) => (
                  <button key={l} type="button" aria-pressed={previewLang === l}
                    data-opening-preview-lang={l} onClick={() => setPreviewLang(l)}
                    style={{ ...S.chip, ...S.chipSmall, ...(previewLang === l ? S.chipOn : null) }}>
                    {t.opPreviewLang[l]}</button>
                ))}
              </div>
            </div>
            <p style={S.hint}>{t.opPreviewHint}</p>
            <div style={OP.previewBox}>
              <OPENING_KIT.OpeningWindow key={`${form.animation}-${form.palette}`} item={draft}
                lang={previewLang} image={shownImage} contained height={500} preview
                onClose={() => {}} onConfirm={() => {}} />
            </div>
          </section>
        )}
        <section style={S.card} data-panel="opening-list">
          <div style={S.cardHead}>{t.opList}</div>
          {list === null && <p style={S.hint}>…</p>}
          {list?.length === 0 && <p style={S.hint}>{t.opNone}</p>}
          {listNote && (
            <p style={{ ...S.flash, color: listNote.ok ? GOOD : ACCENT, margin: "0 0 8px" }}
              role="status">{listNote.text}</p>
          )}
          <div style={S.list}>
            {(list ?? []).map((item) => (
              <div key={item.id} style={S.newsRow} data-opening-item={item.id} data-state={item.state}>
                <div style={S.rowTop}>
                  <span style={{ display: "flex", gap: 10, alignItems: "center", minWidth: 0 }}>
                    {imageOf(item) && <img src={imageOf(item)} alt="" style={OP.rowThumb} />}
                    <span style={S.newsRowTitle} data-user-content
                      lang={lang === "en" && item.title_en ? "en" : "tr"}>
                      {lang === "en" && item.title_en ? item.title_en : item.title_tr}</span>
                  </span>
                  <span style={{ ...S.pill, color: inkOf(OPENING_TONE[item.state]),
                                 borderColor: OPENING_TONE[item.state] }} data-opening-state>
                    {t.opStates[item.state] ?? item.state}</span>
                </div>
                <div style={S.newsRowMeta}>
                  {t.opAnimations[item.animation]} · {openingAudience(t, item)} · {item.must_confirm
                    ? t.opConfirmShort : t.opRepeats[item.repeat]}
                </div>
                <div style={S.newsRowMeta}>{openingWhen(t, lang, item)}</div>
                <div style={S.newsRowMeta} data-opening-counts data-seen={item.seen}
                  data-confirmed={item.confirmed} data-visitors={item.visitor_views}>
                  {[plural(t, "opSeen", item.seen).replace("{n}", item.seen),
                    item.must_confirm && plural(t, "opConfirmed", item.confirmed).replace("{n}", item.confirmed),
                    item.audience === "everyone"
                      && plural(t, "opVisitors", item.visitor_views).replace("{n}", item.visitor_views)]
                    .filter(Boolean).join(" · ")}
                </div>
                {asking === item.id ? (
                  <div style={S.confirm}>
                    <p style={S.confirmBody}>{t.opRemoveAsk}</p>
                    <div style={S.actions}>
                      <button onClick={() => remove(item.id)} disabled={busy} style={S.smallPrimary}
                        data-action="opening-remove-yes">{t.opRemoveYes}</button>
                      <button onClick={() => setAsking(null)} style={S.smallGhost}>{t.cancel}</button>
                    </div>
                  </div>
                ) : (
                  <div style={S.reviewActions}>
                    {canWrite && (
                      <button onClick={() => edit(item)} style={S.smallGhost}
                        data-action="opening-edit">{t.opEditBtn}</button>
                    )}
                    <button onClick={() => setFull({ item, image: imageOf(item), lang: previewLang })}
                      style={S.smallGhost} data-action="opening-show">{t.opShow}</button>
                    {canWrite && (
                      <button onClick={() => flip(item)} disabled={busy} style={S.smallGhost}
                        data-action="opening-switch">{item.active ? t.opOff : t.opOn}</button>
                    )}
                    {canWrite && (
                      <button onClick={() => setAsking(item.id)} style={S.smallGhost}
                        data-action="opening-remove">{t.opRemove}</button>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
      {full && (
        <OPENING_KIT.OpeningWindow item={full.item} lang={full.lang} image={full.image} preview
          onClose={() => setFull(null)} onConfirm={() => setFull(null)} onGo={() => {}} />
      )}
    </div>
  );
}

const OP = {
  section: { marginTop: 16, paddingTop: 12, borderTop: `1px solid ${LINE}` },
  anims: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 8,
           marginTop: 6 },
  anim: { textAlign: "left", padding: "9px 11px", borderRadius: 10, border: `1px solid ${LINE}`,
          background: CARD, color: TEXT, cursor: "pointer", display: "grid", gap: 3, minHeight: 44,
          alignContent: "start" },
  animOn: { borderColor: ACCENT, boxShadow: `inset 0 0 0 1px ${ACCENT}`, background: "var(--soft)" },
  animName: { fontSize: 13.5, fontWeight: 700 },
  animHelp: { fontSize: 12, color: MUTED, lineHeight: 1.35 },
  swatches: { display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 },
  swatch: { display: "inline-flex", alignItems: "center", gap: 8, padding: "6px 12px", minHeight: 36,
            borderRadius: 99, border: `1px solid ${LINE}`, background: CARD, color: TEXT,
            cursor: "pointer", fontSize: 13 },
  swatchOn: { borderColor: ACCENT, boxShadow: `inset 0 0 0 1px ${ACCENT}` },
  dots: { display: "inline-flex", alignItems: "center" },
  dot: { width: 14, height: 14, borderRadius: "50%", border: "1px solid rgba(0,0,0,.18)" },
  picture: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", marginTop: 6 },
  thumb: { width: 104, height: 78, objectFit: "contain", borderRadius: 8, border: `1px solid ${LINE}`,
           background: "var(--soft)" },
  rowThumb: { width: 52, height: 40, objectFit: "contain", borderRadius: 6, border: `1px solid ${LINE}`,
              background: "var(--soft)", flexShrink: 0 },
  previewBox: { position: "relative", height: 500, borderRadius: 12, overflow: "hidden",
                border: `1px solid ${LINE}`, marginTop: 4,
                background: "linear-gradient(180deg, var(--soft), var(--card))" },
};

/* --------------------------------- e-mail ---------------------------------- */

/* An e-mail to people on the platform: written here, sent by a full
   administrator, and taken out in the background a few messages a minute
   behind the sign-in codes. Every administrator sees what was sent and how far
   it has got. */

const MAIL_LIMITS = { subject: 150, body: 5000 };
const MAIL_ROLES = ["student", "academic", "admin_staff"];
const EMPTY_MAIL = { subject: "", body: "", subject_en: "", body_en: "", mode: "all",
                     roles: [...MAIL_ROLES], unit_ids: [], people: [] };
const MAIL_TONE = { sending: WARN, done: GOOD, cancelled: MUTED };

const SAMPLE_MAIL = {
  can_send: true,
  pace: { per_minute: 3, per_day: 225, mail_per_day: 450, sent_today: 38, pending: 0 },
  campaigns: [
    { id: 2, subject: "Yapay Zekâ ve Akademik Dürüstlük Söyleşisi",
      body: "Merhaba,\n\nYAZEM'in bu dönemki söyleşisi 8 Aralık'ta saat 14.00'te Kültür Merkezi'nde. Katılım serbest.\n\nSDÜ YAZEM",
      subject_en: "Talk on AI and Academic Integrity",
      body_en: "Hello,\n\nThis semester's AIARC / YAZEM talk is on 8 December at 2 pm at the Cultural Center. Everyone is welcome.",
      audience: { mode: "all" }, created_at: "2026-11-29T10:05:00+03:00", by: "Ayten Kaya",
      total: 417, sent: 412, pending: 0, failed: 2, skipped: 3, cancelled: 0, state: "done" },
    { id: 1, subject: "Mühendislik öğrencilerine yeni vakalar",
      body: "Merhaba,\n\nBu hafta mühendislik öğrencileri için iki yeni vaka açıldı.\n\nSDÜ YAZEM",
      subject_en: null, body_en: null,
      audience: { mode: "groups", roles: ["student"], unit_ids: [2],
                  units: ["Mühendislik ve Doğa Bilimleri Fakültesi"] },
      created_at: "2026-11-27T15:40:00+03:00", by: "Ayten Kaya",
      total: 120, sent: 120, pending: 0, failed: 0, skipped: 0, cancelled: 0, state: "done" },
  ],
};

/* How long the background takes for this many messages at the present pace. */
function mailTime(m, n, pace) {
  const perMinute = Math.max(1, pace?.per_minute ?? 3);
  const perDay = Math.max(1, pace?.per_day ?? 225);
  const say = (key, k) => plural(m, key, k).replace("{n}", k);
  if (n > perDay) return say("days", Math.ceil(n / perDay));
  const minutes = Math.max(1, Math.ceil(n / perMinute));
  return minutes < 60 ? say("minutes", minutes) : say("hours", Math.ceil(minutes / 60));
}

function mailAudience(m, a) {
  if (!a || a.mode === "all") return m.everyone;
  if (a.mode === "people") return plural(m, "people", a.people).replace("{n}", a.people);
  const roles = (a.roles ?? []).map((r) => m.role[r] ?? r).join(", ");
  return `${roles} · ${a.units?.length ? a.units.join(", ") : m.allUnits}`;
}

function MailTab({ t, lang, narrow, live, offline, preset, onPreset }) {
  const m = t.mail;
  const [data, setData] = useState(null);
  // Opened from a person's row in the people list: an e-mail to that person.
  const [form, setForm] = useState(() => (preset?.people?.length
    ? { ...EMPTY_MAIL, mode: "people", people: preset.people } : EMPTY_MAIL));
  const [presetFor, setPresetFor] = useState(() => preset?.people?.[0] ?? null);
  const [unitFind, setUnitFind] = useState("");
  const [reach, setReach] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [error, setError] = useState(null);
  const [asking, setAsking] = useState(false);
  const [stopping, setStopping] = useState(null);
  // What the last stop did, said beside the list where it was asked for.
  const [listNote, setListNote] = useState(null);
  const canSend = offline || Boolean(data ? data.can_send : live.who.can_send_mail);
  // The demo shows a full administrator the form without sending anything.
  const demoMode = Boolean(data?.demo);
  const showForm = canSend || (demoMode && Boolean(live.who.can_send_mail));

  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_MAIL); return; }
    try { setData(await admin.mail()); }
    catch (e) { setError(e.message); setData({ campaigns: [], pace: null, can_send: false }); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);
  // While messages are on their way the list keeps itself up to date.
  const sending = (data?.campaigns ?? []).some((c) => c.state === "sending");
  useEffect(() => {
    if (offline || !sending) return undefined;
    const id = setInterval(load, 15000);
    return () => clearInterval(id);
  }, [offline, sending, load]);

  const set = (patch) => {
    setForm((f) => ({ ...f, ...patch })); setFlash(null); setAsking(false); setError(null);
  };
  const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const audience = form.mode === "all" ? { mode: "all" }
    : form.mode === "groups" ? { mode: "groups", roles: form.roles, unit_ids: form.unit_ids }
      : { mode: "people", person_ids: form.people.map((x) => x.person_id) };
  const audienceKey = JSON.stringify(audience);
  const audienceOk = form.mode === "all"
    || (form.mode === "groups" ? form.roles.length > 0 : form.people.length > 0);

  // How many the e-mail would reach, asked again a moment after the choice changes.
  useEffect(() => {
    if (!showForm || !audienceOk) { setReach(null); return undefined; }
    if (offline) {
      setReach(form.mode === "people" ? { count: form.people.length, opted_out: 0 }
        : { count: 412, opted_out: 5 });
      return undefined;
    }
    let stop = false;
    setReach("…");
    const id = setTimeout(() => {
      admin.mailCount(JSON.parse(audienceKey))
        .then((r) => { if (!stop) setReach(r); })
        .catch((e) => { if (!stop) { setReach(null); setError(e.message); } });
    }, 350);
    return () => { stop = true; clearTimeout(id); };
  }, [audienceKey, audienceOk, showForm, offline]);

  /* Opened from the people list: the form comes into view with the subject
     ready to be typed, and the panel forgets the person, so the next visit to
     this tab starts empty. */
  const formRef = React.useRef(null);
  const subjectRef = React.useRef(null);
  useEffect(() => {
    if (!preset) return;
    onPreset?.();
    const box = formRef.current;
    if (box) window.scrollTo(0, Math.max(0, box.getBoundingClientRect().top + window.scrollY - 84));
    subjectRef.current?.focus({ preventScroll: true });
  }, []);

  const enSubject = form.subject_en.trim(), enBody = form.body_en.trim();
  const enHalf = Boolean(enSubject) !== Boolean(enBody);
  const enOk = !enSubject && !enBody
    || (enSubject.length >= 3 && enBody.length > 0 && form.subject_en.length <= MAIL_LIMITS.subject
        && form.body_en.length <= MAIL_LIMITS.body);
  const ready = form.subject.trim().length >= 3 && form.subject.length <= MAIL_LIMITS.subject
    && form.body.trim().length > 0 && form.body.length <= MAIL_LIMITS.body && enOk && audienceOk;
  const count = reach && reach !== "…" ? reach.count : null;
  const pace = data?.pace ?? SAMPLE_MAIL.pace;
  const body = {
    subject: form.subject, body: form.body,
    subject_en: enSubject ? form.subject_en : null, body_en: enBody ? form.body_en : null,
    audience,
  };

  const test = async () => {
    if (offline) { setFlash({ ok: false, text: t.notSaved }); return; }
    setBusy(true); setError(null); setFlash(null);
    try {
      const r = await admin.mailTest(body);
      setFlash({ ok: true, text: r.languages?.length > 1 ? m.testSentEn : m.testSent });
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const send = async () => {
    if (offline) { setFlash({ ok: false, text: t.notSaved }); setAsking(false); return; }
    setBusy(true); setError(null); setFlash(null);
    try {
      const r = await admin.mailSend(body);
      setForm(EMPTY_MAIL); setUnitFind(""); setPresetFor(null);
      setFlash({ ok: true, text: plural(m, "queued", r.total).replace("{n}", r.total) });
      load();
    } catch (e) { setError(e.message); }
    finally { setBusy(false); setAsking(false); }
  };

  const stop = async (id) => {
    if (offline) { setListNote({ ok: false, text: t.notSaved }); setStopping(null); return; }
    setBusy(true); setListNote(null);
    try {
      const r = await admin.mailStop(id);
      setListNote({ ok: true, text: plural(m, "stopped", r.stopped).replace("{n}", r.stopped) });
      load();
    } catch (e) { setListNote({ ok: false, text: e.message }); }
    finally { setBusy(false); setStopping(null); }
  };

  const units = (live.units ?? []).filter((u) => u.depth > 0 && !u.closed)
    .filter((u) => !unitFind.trim()
      || u.name.toLocaleLowerCase("tr").includes(unitFind.trim().toLocaleLowerCase("tr")));
  const list = data?.campaigns ?? null;
  const chars = (n, max) => m.chars.replace("{n}", n).replace("{max}", max);

  return (
    <div style={{ ...S.split, gridTemplateColumns: narrow ? "1fr" : "minmax(0, 1fr) minmax(0, 1fr)" }}>
      {showForm ? (
        <section style={S.card} data-panel="mail-form" ref={formRef}>
          <div style={S.cardHead}>{m.newHead}</div>
          {offline && <p style={{ ...S.note, marginTop: 0 }}>{m.sample}</p>}
          {demoMode && <p style={{ ...S.note, marginTop: 0 }} data-mail-demo>{m.demoNote}</p>}
          {presetFor && form.mode === "people"
            && form.people.some((x) => x.person_id === presetFor.person_id) && (
            <p style={{ ...S.note, marginTop: 0 }} data-mail-preset={presetFor.person_id}>
              {m.presetNote.replace("{who}", mailWho(presetFor))}
            </p>
          )}
          <label style={S.newsField}>
            <span style={S.fieldCap}>{m.subject}</span>
            <input value={form.subject} onChange={(e) => set({ subject: e.target.value })}
              maxLength={MAIL_LIMITS.subject + 20} style={{ ...S.input, width: "100%" }}
              data-field="mail-subject" ref={subjectRef} />
            <span style={S.newsCount}>{chars(form.subject.length, MAIL_LIMITS.subject)}</span>
          </label>
          <label style={S.newsField}>
            <span style={S.fieldCap}>{m.body}</span>
            <textarea value={form.body} onChange={(e) => set({ body: e.target.value })}
              rows={8} style={{ ...S.textarea, minHeight: 170 }} data-field="mail-body" />
            <span style={S.newsCount}>{m.bodyHint} {chars(form.body.length, MAIL_LIMITS.body)}</span>
          </label>
          <div style={S.newsEnglish} data-panel="mail-english">
            <label style={S.newsField}>
              <span style={S.fieldCap}>{m.subjectEn}</span>
              <input value={form.subject_en} onChange={(e) => set({ subject_en: e.target.value })}
                maxLength={MAIL_LIMITS.subject + 20} style={{ ...S.input, width: "100%" }}
                lang="en" data-field="mail-subject-en" />
            </label>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{m.bodyEn}</span>
              <textarea value={form.body_en} onChange={(e) => set({ body_en: e.target.value })}
                rows={5} style={{ ...S.textarea, minHeight: 110 }} lang="en"
                data-field="mail-body-en" />
            </label>
            <p style={{ ...S.newsCount, margin: 0 }}>{m.enHint}</p>
            {enHalf && (
              <p style={{ ...S.errline, margin: "6px 0 0" }} role="status" data-mail-en-half>
                {m.enHalf}
              </p>
            )}
          </div>

          <div style={S.newsField}>
            <span style={S.fieldCap}>{m.to}</span>
            <div style={CA.choices} role="radiogroup" aria-label={m.to}>
              {["all", "groups", "people"].map((k) => (
                <label key={k} style={CA.choice}>
                  <input type="radio" name="mail-mode" checked={form.mode === k}
                    onChange={() => set({ mode: k })} data-field={`mail-mode-${k}`} />
                  {m.modes[k]}
                </label>
              ))}
            </div>
          </div>
          {form.mode === "groups" && (
            <>
              <div style={S.newsField}>
                <span style={S.fieldCap}>{m.roles}</span>
                <div style={CA.choices}>
                  {MAIL_ROLES.map((r) => (
                    <label key={r} style={CA.choice}>
                      <input type="checkbox" checked={form.roles.includes(r)}
                        data-field={`mail-role-${r}`}
                        onChange={() => set({ roles: toggle(form.roles, r) })} />
                      {m.role[r]}
                    </label>
                  ))}
                </div>
              </div>
              <div style={S.newsField}>
                <span style={S.fieldCap}>{m.units}</span>
                <p style={{ ...S.hint, marginTop: 0 }}>{m.unitsHint}</p>
                <input value={unitFind} onChange={(e) => setUnitFind(e.target.value)}
                  placeholder={m.unitFind} style={{ ...S.input, width: "100%" }} />
                <div style={CA.pickList} data-list="mail-units">
                  {units.map((u) => (
                    <label key={u.id} style={{ ...CA.pick, paddingLeft: 6 + (u.depth - 1) * 16 }}
                      data-unit={u.id}>
                      <input type="checkbox" checked={form.unit_ids.includes(u.id)}
                        onChange={() => set({ unit_ids: toggle(form.unit_ids, u.id) })} />
                      {u.name}
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
          {form.mode === "people" && (
            <MailPeople t={t} m={m} lang={lang} live={live} offline={offline}
              people={form.people} onPeople={(people) => set({ people })} />
          )}

          {audienceOk && reach && (
            <p style={S.mailReach} role="status" data-mail-reach={count ?? ""}>
              {reach === "…" ? m.counting
                : count === 0 ? m.countNone : plural(m, "count", count).replace("{n}", count)}
              {reach !== "…" && reach.opted_out > 0 && (
                <> {plural(m, "optedOut", reach.opted_out).replace("{n}", reach.opted_out)}</>
              )}
            </p>
          )}

          {error && <div style={{ ...S.errline, margin: "12px 0 0" }} role="alert">{error}</div>}
          {asking && count ? (
            <div style={S.confirm} data-panel="mail-confirm">
              <div style={S.confirmTitle}>{plural(m, "askTitle", count).replace("{n}", count)}</div>
              <p style={S.confirmBody}>
                {m.askBody.replace("{minute}", pace.per_minute).replace("{day}", pace.per_day)
                  .replace("{time}", mailTime(m, count, pace))}
              </p>
              <div style={S.actions}>
                <button onClick={send} disabled={busy} style={S.smallPrimary}
                  data-action="mail-send-yes">{busy ? "…" : m.askYes}</button>
                <button onClick={() => setAsking(false)} style={S.smallGhost}>{t.cancel}</button>
              </div>
            </div>
          ) : (
            <div style={S.actions}>
              <button onClick={() => setAsking(true)} disabled={!canSend || !ready || !count || busy}
                data-action="mail-send"
                style={{ ...S.primary, ...(!canSend || !ready || !count || busy ? S.disabled : null) }}>
                {m.send}
              </button>
              <button onClick={test} disabled={!canSend || !ready || busy} data-action="mail-test"
                style={{ ...S.ghost, ...(!canSend || !ready || busy ? S.disabled : null) }}>
                {m.test}
              </button>
              {flash && (
                <span style={{ ...S.flash, color: flash.ok ? GOOD : ACCENT }} role="status">
                  {flash.text}
                </span>
              )}
            </div>
          )}
        </section>
      ) : (
        <section style={S.card} data-readonly>
          <p style={S.note}>{m.readOnly}</p>
        </section>
      )}

      <section style={S.card} data-panel="mail-list">
        <div style={S.cardHead}>{m.list}</div>
        {data?.pace && (
          <p style={{ ...S.note, marginTop: 0 }} data-mail-pace>
            {m.pace.replace("{minute}", pace.per_minute).replace("{day}", pace.per_day)
              .replace("{today}", pace.sent_today).replace("{pending}", pace.pending)}
          </p>
        )}
        {!showForm && error && <div style={{ ...S.errline, margin: "0 0 10px" }} role="alert">{error}</div>}
        {listNote && (listNote.ok ? (
          <p style={{ ...S.flash, margin: "0 0 10px" }} role="status" data-mail-list-note>
            {listNote.text}
          </p>
        ) : (
          <div style={{ ...S.errline, margin: "0 0 10px" }} role="alert" data-mail-list-note>
            {listNote.text}
          </div>
        ))}
        {list === null && <p style={S.hint}>…</p>}
        {list?.length === 0 && <p style={S.hint}>{m.none}</p>}
        <div style={S.list}>
          {(list ?? []).map((c) => (
            <div key={c.id} style={S.newsRow} data-mail={c.id} data-state={c.state}>
              <div style={S.rowTop}>
                <span style={S.newsRowTitle} data-user-content>{c.subject}</span>
                <span style={{ ...S.pill, color: inkOf(MAIL_TONE[c.state]),
                               borderColor: MAIL_TONE[c.state] }}>
                  {m.states[c.state] ?? c.state}
                </span>
              </div>
              <div style={S.newsRowMeta}>
                {mailAudience(m, c.audience)} · {fullDay(c.created_at, lang)}
                {c.by ? ` · ${m.by.replace("{who}", c.by)}` : ""}
              </div>
              <div style={S.newsRowMeta} data-mail-progress>
                {[m.progress.replace("{sent}", c.sent).replace("{total}", c.total),
                  c.pending > 0 && m.pending.replace("{n}", c.pending),
                  c.failed > 0 && m.failed.replace("{n}", c.failed),
                  c.skipped > 0 && m.skipped.replace("{n}", c.skipped),
                  c.cancelled > 0 && m.cancelled.replace("{n}", c.cancelled)]
                  .filter(Boolean).join(" · ")}
              </div>
              <p style={{ ...S.newsRowBody, display: "-webkit-box", WebkitLineClamp: 4,
                          WebkitBoxOrient: "vertical", overflow: "hidden" }}
                data-user-content>{c.body.replace(/\n\s*\n+/g, "\n")}</p>
              {c.subject_en && (
                <div style={S.newsRowMeta} lang="en">
                  {m.hasEn}: <span data-user-content>{c.subject_en}</span>
                </div>
              )}
              {canSend && c.pending > 0 && (stopping === c.id ? (
                <div style={S.confirm}>
                  <p style={S.confirmBody}>{m.stopAsk}</p>
                  <div style={S.actions}>
                    <button onClick={() => stop(c.id)} disabled={busy} style={S.smallPrimary}
                      data-action="mail-stop-yes">{m.stopYes}</button>
                    <button onClick={() => setStopping(null)} style={S.smallGhost}>{t.cancel}</button>
                  </div>
                </div>
              ) : (
                <div style={S.reviewActions}>
                  <button onClick={() => { setStopping(c.id); setListNote(null); }}
                    style={S.smallGhost} data-action="mail-stop">{m.stop}</button>
                </div>
              ))}
            </div>
          ))}
        </div>
        {(list ?? []).some((c) => c.skipped > 0) && <p style={S.hint}>{m.skippedHelp}</p>}
      </section>
    </div>
  );
}

/* As many people as an e-mail to chosen people may go to, as the server says. */
const MAIL_PICK_MAX = 10000;
const MAIL_PAGE = 25;
// Chips shown under the list; the rest are counted.
const MAIL_CHIPS = 30;
// Suspended accounts get no e-mail, so the list never holds them.
const MAIL_STATES = ["approved", "unapproved", "incomplete", "waiting"];

/* A person chosen for an e-mail: enough to show them, and the address only
   for someone who has no name on the platform yet. */
function mailBrief(x) {
  return { person_id: x.person_id, name: x.name, username: x.username,
           ...(!x.name && !x.username && x.email ? { email: x.email } : {}) };
}

function mailWho(x) {
  return x.name || (x.username ? `@${x.username}` : null) || x.email || `#${x.person_id}`;
}

/* Whether a unit is the one chosen or lies under it, for the sample people. */
function unitUnder(units, id, top) {
  const byId = new Map((units ?? []).map((u) => [u.id, u]));
  for (let u = byId.get(id); u; u = byId.get(u.parent)) if (u.id === top) return true;
  return false;
}

/* Offline, the sample people stand in for the accounts in use. */
function sampleMailPeople({ q = "", role = "", state = "", unit = "" }, units) {
  const items = samplePeople({ q, role, state }).items
    .filter((p) => p.status === "active" && (!unit || unitUnder(units, p.unit_id, Number(unit))));
  return { items, total: items.length };
}

/* Choosing who gets an e-mail, one by one or many at once. A search and three
   filters narrow the accounts in use, a page at a time, each with a box. The
   box above the list takes everyone shown and a button everyone found. Those
   chosen stay chosen while the search changes and are listed below it. */
function MailPeople({ t, m, lang, live, offline, people, onPeople, takeAll: canTakeAll = true,
                     mailMarks = true }) {
  const [q, setQ] = useState("");
  const [filters, setFilters] = useState({ role: "", unit: "", state: "" });
  const [list, setList] = useState(null);          // { items, total }
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);          // what choosing everyone found did
  const [error, setError] = useState(null);
  const chosen = useMemo(() => new Set(people.map((x) => x.person_id)), [people]);
  // A single letter would find nearly everyone, so the search waits for two.
  const query = q.trim().length === 1 ? "" : q.trim();
  const asked = useMemo(() => ({ q: query, ...filters }), [query, filters]);
  const key = JSON.stringify(asked);
  const count = (n) => n.toLocaleString(lang === "en" ? "en-US" : "tr-TR");

  const fetchPage = (offset) => (offline
    ? Promise.resolve(sampleMailPeople(asked, live.units))
    : admin.people({ ...asked, openOnly: true, offset, limit: MAIL_PAGE }));

  // A moment after the typing stops or a filter changes.
  useEffect(() => {
    let stop = false;
    setNote(null); setError(null);
    const id = setTimeout(() => {
      fetchPage(0).then((r) => { if (!stop) setList(r); })
        .catch((e) => { if (!stop) { setList({ items: [], total: 0 }); setError(e.message); } });
    }, 300);
    return () => { stop = true; clearTimeout(id); };
  }, [key, offline]);

  const more = async () => {
    setBusy(true); setError(null);
    try {
      const next = await fetchPage(list.items.length);
      setList((l) => ({ ...next, items: [...l.items, ...next.items] }));
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  // The new ones go after those already chosen, each once.
  const joined = (have, extra) => {
    const seen = new Set(have.map((x) => x.person_id));
    const out = [...have];
    for (const x of extra) {
      if (!seen.has(x.person_id)) { seen.add(x.person_id); out.push(mailBrief(x)); }
    }
    return out;
  };
  const choose = (next) => { setNote(null); onPeople(next.slice(0, MAIL_PICK_MAX)); };

  const shown = list?.items ?? [];
  const total = list?.total ?? 0;
  const shownOn = shown.filter((x) => chosen.has(x.person_id)).length;
  const allShown = shown.length > 0 && shownOn === shown.length;
  const flip = (x) => choose(chosen.has(x.person_id)
    ? people.filter((y) => y.person_id !== x.person_id) : joined(people, [x]));
  const flipShown = () => {
    if (allShown) {
      const off = new Set(shown.map((x) => x.person_id));
      choose(people.filter((y) => !off.has(y.person_id)));
    } else choose(joined(people, shown));
  };

  const takeAll = async () => {
    setBusy(true); setError(null); setNote(null);
    try {
      const r = offline ? sampleMailPeople(asked, live.units) : await admin.mailPeople(asked);
      const merged = joined(people, r.items ?? []);
      const kept = merged.slice(0, MAIL_PICK_MAX);
      onPeople(kept);
      const added = kept.length - people.length;
      const capped = r.total > (r.items ?? []).length || merged.length > MAIL_PICK_MAX;
      setNote([added ? plural(m, "pickedAll", added).replace("{n}", count(added)) : m.pickedNone,
               capped ? m.pickCap.replace("{max}", count(MAIL_PICK_MAX)) : null]
        .filter(Boolean).join(" "));
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  };

  const units = (live.units ?? []).filter((u) => u.depth > 0 && !u.closed);
  const filterBy = (k, v) => setFilters((f) => ({ ...f, [k]: v }));
  return (
    <div style={S.newsField} data-panel="mail-people">
      <p style={{ ...S.hint, marginTop: 0 }}>{m.peopleHint}</p>
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={m.find}
        style={{ ...S.input, width: "100%" }} data-field="mail-find" />
      <div style={S.filterRow}>
        <label style={S.filterField}>
          <span style={S.filterCap}>{t.pfRole}</span>
          <select value={filters.role} onChange={(e) => filterBy("role", e.target.value)}
            style={S.filterSelect} data-filter="mail-role">
            <option value="">{t.pfAll}</option>
            {PEOPLE_ROLES.map((r) => <option key={r} value={r}>{t.pfRoles[r]}</option>)}
          </select>
        </label>
        <label style={S.filterField}>
          <span style={S.filterCap}>{m.unit}</span>
          <select value={filters.unit} onChange={(e) => filterBy("unit", e.target.value)}
            style={S.filterSelect} data-filter="mail-unit">
            <option value="">{t.pfAll}</option>
            {units.map((u) => (
              <option key={u.id} value={String(u.id)}>
                {"   ".repeat(Math.max(0, u.depth - 1))}{u.name}
              </option>
            ))}
          </select>
        </label>
        <label style={S.filterField}>
          <span style={S.filterCap}>{t.pfState}</span>
          <select value={filters.state} onChange={(e) => filterBy("state", e.target.value)}
            style={S.filterSelect} data-filter="mail-state">
            <option value="">{t.pfAll}</option>
            {MAIL_STATES.map((k) => <option key={k} value={k}>{t.pfStates[k]}</option>)}
          </select>
        </label>
      </div>
      {error && <div style={S.errline} role="alert">{error}</div>}
      {list && (
        <div style={MP.head}>
          <label style={{ ...CA.choice, fontSize: 13.5 }}>
            <input type="checkbox" checked={allShown} disabled={!shown.length}
              ref={(el) => { if (el) el.indeterminate = shownOn > 0 && !allShown; }}
              onChange={flipShown} data-field="mail-pick-page" />
            {m.pageAll}
          </label>
          <span style={MP.meta} data-found-total={total}>
            {plural(m, "found", total).replace("{n}", count(total))}
          </span>
        </div>
      )}
      <div style={{ ...CA.pickList, maxHeight: 340, marginTop: 4 }} data-list="mail-found">
        {list === null && <p style={{ ...S.hint, padding: "4px 6px" }}>…</p>}
        {list && !shown.length && <p style={{ ...S.hint, padding: "4px 6px" }}>{m.findNone}</p>}
        {shown.map((x) => (
          <label key={x.person_id} style={MP.row} data-found={x.person_id}>
            <input type="checkbox" checked={chosen.has(x.person_id)} onChange={() => flip(x)}
              data-pick={x.person_id} style={{ marginTop: 3, flexShrink: 0 }} />
            <span style={{ flex: 1, minWidth: 0, display: "grid", gap: 1 }}>
              <span style={{ overflowWrap: "anywhere" }}>
                <span data-user-content>{x.name || x.email || `#${x.person_id}`}</span>
                {x.username && <span style={S.mono} data-user-content> @{x.username}</span>}
              </span>
              <span style={MP.meta}>
                {[t.pfRoles[x.role] ?? x.role,
                  [x.faculty, x.department].filter(Boolean).join(" / ")].filter(Boolean).join(" · ")}
              </span>
            </span>
            {mailMarks && x.mail_off && (
              <span style={{ ...S.pill, color: MUTED, borderColor: LINE, flexShrink: 0 }}
                data-mail-off>{m.mailOff}</span>
            )}
          </label>
        ))}
        {list && shown.length < total && (
          <button type="button" onClick={more} disabled={busy}
            style={{ ...S.smallGhost, margin: 6 }} data-action="mail-more">{t.pfMore}</button>
        )}
      </div>
      {canTakeAll && list && total > shown.length && (
        <div style={{ marginTop: 8 }}>
          <button type="button" onClick={takeAll} disabled={busy} style={S.smallGhost}
            data-action="mail-pick-all">
            {m.pickAll.replace("{n}", count(Math.min(total, MAIL_PICK_MAX)))}
          </button>
        </div>
      )}
      {note && <p style={{ ...S.flash, margin: "8px 0 0" }} role="status" data-mail-pick-note>{note}</p>}
      {people.length > 0 && (
        <div style={MP.chosen}>
          <div style={{ ...MP.head, marginTop: 0 }}>
            <span style={S.fieldCap} data-chosen={people.length}>
              {plural(m, "chosen", people.length).replace("{n}", count(people.length))}
            </span>
            <button type="button" onClick={() => choose([])} style={S.smallGhost}
              data-action="mail-pick-clear">{m.clear}</button>
          </div>
          <div style={CA.choices} data-list="mail-picked">
            {people.slice(0, MAIL_CHIPS).map((x) => (
              <span key={x.person_id} style={S.mailChip} data-picked={x.person_id}>
                <span data-user-content>{mailWho(x)}</span>
                <button type="button" aria-label={`${m.remove}: ${mailWho(x)}`}
                  style={S.mailChipX}
                  onClick={() => choose(people.filter((y) => y.person_id !== x.person_id))}>✕</button>
              </span>
            ))}
            {people.length > MAIL_CHIPS && (
              <span style={MP.meta} data-picked-more={people.length - MAIL_CHIPS}>
                {m.chosenMore.replace("{n}", count(people.length - MAIL_CHIPS))}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const MP = {
  head: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
          flexWrap: "wrap", marginTop: 10 },
  meta: { fontSize: 12, color: MUTED, lineHeight: 1.4 },
  row: { display: "flex", alignItems: "flex-start", gap: 9, padding: "7px 6px", fontSize: 13.5,
         borderBottom: `1px solid ${LINE}`, cursor: "pointer", minWidth: 0 },
  chosen: { marginTop: 12, paddingTop: 10, borderTop: `1px solid ${LINE}`, display: "grid", gap: 8 },
};

/* ----------------------------- marks and medals ---------------------------- */

const AWARD_GROUP_CODES = ["marks", "super", "mega", "ultra"];
const AWARD_DIMS = ["prompt_design", "verification", "integrity", "privacy", "manipulation",
                    "op_security", "boundaries"];
/* Each kind of condition with the settings it starts from. */
const RULE_START = {
  manual: {}, cases: { count: 10 }, case: { case_key: "", perfect: false },
  area: { dimension: "any", tier: 1, count: 3 }, level: { level: 3 }, streak: { weeks: 4 },
  calibration: { max_brier: 0.15, min_answers: 30 }, points: { points: 250 },
};
const EMPTY_AWARD = { id: null, category: "super", name_tr: "", name_en: "", what_tr: "",
                      what_en: "", rule: { kind: "cases", count: 10 }, active: true, position: 0 };

const SAMPLE_AWARDS = {
  categories: AWARD_GROUP_CODES.map((code) => ({ code })),
  awards: [
    { id: 1, code: "honest_doubt", category: "marks", name_tr: "Dürüst Tereddüt",
      name_en: "Honest Doubt",
      what_tr: "Yanıldığın on adımda bunun önceden sezilip düşük bir güven (%50 ya da %60) seçilmesi. Bilmediğini bilmenin karşılığıdır.",
      what_en: null, rule: { kind: "honest_doubt" }, built_in: true, active: true, position: 3,
      image: null, holders: 246, by_hand: 0 },
    { id: 7, code: "award-7", category: "super", name_tr: "On Vaka", name_en: "Ten Cases",
      what_tr: "On vakanın bitirilmesi.", what_en: "Finish ten cases.",
      rule: { kind: "cases", count: 10 }, built_in: false, active: true, position: 1,
      image: null, holders: 1278, by_hand: 0 },
    { id: 12, code: "award-12", category: "marks", name_tr: "Kampüs Elçisi",
      name_en: "Campus Envoy",
      what_tr: "Yapay zekâ okuryazarlığını kampüste yaygınlaştırmaya katkı verenlere yönetim tarafından verilir.",
      what_en: null, rule: { kind: "manual" }, built_in: false, active: true, position: 6,
      image: null, holders: 3, by_hand: 3 },
  ],
  can_write: true, can_grant: true,
};

const fillIn = (text, vars) => Object.entries(vars).reduce(
  (out, [k, v]) => out.split(`{${k}}`).join(String(v)), text);

/* A condition in words: shown in the list, and offered as the description. */
function ruleText(t, rule, cases) {
  const r = t.awR;
  switch (rule?.kind) {
    case "manual": return r.manual;
    case "cases": return fillIn(r.cases, { n: rule.count });
    case "case": {
      const title = cases.find((c) => c.key === rule.case_key)?.title ?? rule.case_key;
      return fillIn(rule.perfect ? r.casePerfect : r.case, { c: `“${title}”` });
    }
    case "area": return rule.dimension === "any"
      ? fillIn(r.areaAny, { k: rule.count, tier: t.awTiers[rule.tier - 1] })
      : fillIn(r.areaOne, { area: t.awDims[rule.dimension], tier: t.awTiers[rule.tier - 1] });
    case "level": return fillIn(r.level, { n: rule.level, name: t.awLevels[rule.level] });
    case "streak": return fillIn(r.streak, { n: rule.weeks });
    case "calibration": return fillIn(r.calibration, {
      n: rule.min_answers,
      b: Number(rule.max_brier).toLocaleString(t === L.en ? "en-GB" : "tr-TR",
                                               { minimumFractionDigits: 2 }) });
    case "points": return fillIn(r.points, { n: rule.points });
    default: return "";
  }
}

/* A square picture, redrawn in the browser at most 512 × 512, so nothing
   written alongside the original (a location, the device, dates) is sent. */
async function prepareMedal(file, t) {
  if (!PICTURE_TYPES.includes(file.type)) throw new Error(t.picType);
  if (file.size > PICTURE_MAX) throw new Error(t.picTooBig);
  let bitmap;
  try { bitmap = await createImageBitmap(file); }
  catch { throw new Error(t.picUnreadable); }
  const side = Math.min(512, bitmap.width, bitmap.height);
  if (side < 96) {
    bitmap.close?.();
    throw new Error(t.awPicTooSmall);
  }
  const canvas = document.createElement("canvas");
  canvas.width = side;
  canvas.height = side;
  const scale = Math.max(side / bitmap.width, side / bitmap.height);
  const w = bitmap.width * scale, h = bitmap.height * scale;
  canvas.getContext("2d").drawImage(bitmap, (side - w) / 2, (side - h) / 2, w, h);
  bitmap.close?.();
  const encode = (type, quality) => new Promise((done) => canvas.toBlob(done, type, quality));
  // WebP keeps a transparent background; a browser that cannot write it gets PNG.
  let blob = await encode("image/webp", 0.9);
  if (!blob || blob.type !== "image/webp") blob = await encode("image/png");
  if (!blob) throw new Error(t.picUnreadable);
  return blob;
}

/* A picture prepared in the browser, as an address an <img> can show. */
const asDataUrl = (blob) => new Promise((done, fail) => {
  const reader = new FileReader();
  reader.onload = () => done(reader.result);
  reader.onerror = () => fail(reader.error);
  reader.readAsDataURL(blob);
});

/* What the award looks like to the people who earn it, in the panel's list. */
const asShown = (a, lang) => ({ ...a, name: (lang === "en" && a.name_en) || a.name_tr });

function Awards({ t, lang, narrow, live, offline }) {
  const [data, setData] = useState(null);
  const [form, setForm] = useState(EMPTY_AWARD);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [error, setError] = useState(null);
  const [asking, setAsking] = useState(null);
  const [opened, setOpened] = useState(null);         // the award whose holders are shown
  // The picture chosen for one not added yet: uploaded right after it is.
  const [pic, setPic] = useState(null);               // { blob, url }
  const [picNote, setPicNote] = useState(null);
  const formTop = React.useRef(null);
  const cases = live.cases ?? [];
  const dropPic = () => { setPic(null); setPicNote(null); };
  const choosePic = async (file) => {
    if (!file) return;
    setPicNote({ ok: true, text: t.picWorking });
    try {
      const blob = await prepareMedal(file, t);
      // Shown as a data address, which the page's own rules allow for pictures.
      setPic({ blob, url: await asDataUrl(blob) });
      setPicNote(null);
    } catch (e) {
      setPicNote({ ok: false, text: e.message });
    }
  };

  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_AWARDS); return; }
    try { setData(await admin.awards()); }
    catch (e) { setError(e.message); setData({ awards: [], can_write: false, can_grant: false }); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  const canWrite = data?.can_write ?? live.who.can_write;
  const canGrant = data?.can_grant ?? false;
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setFlash(null); };
  const setRule = (patch) => set({ rule: { ...form.rule, ...patch } });
  const ready = form.name_tr.trim().length >= 2 && form.what_tr.trim().length >= 5
    && (form.rule.kind !== "case" || form.rule.case_key);

  const suggest = () => set({ what_tr: ruleText(L.tr, form.rule, cases),
                              what_en: ruleText(L.en, form.rule, cases) });

  const save = async () => {
    if (offline) { setFlash({ ok: false, text: t.notSaved }); return; }
    setBusy(true); setError(null); setFlash(null);
    const { id, ...body } = form;
    try {
      const out = id ? await admin.editAward(id, body) : await admin.addAward(body);
      const said = id ? t.awUpdated : t.awAdded;
      let failed = null;
      if (!id && pic) {
        try {
          await admin.setAwardImage(out.id, pic.blob,
                                    `${out.code}.${pic.blob.type === "image/webp" ? "webp" : "png"}`);
        } catch (e) { failed = e.message; }
        dropPic();
      }
      setFlash(failed
        ? { ok: false, text: fillIn(t.awPicFailed, { e: failed }) }
        : { ok: true, text: out.checking ? `${said} ${t.awChecking}` : said });
      // A new one stays open for its picture.
      setForm(id ? EMPTY_AWARD : { ...EMPTY_AWARD, ...pick(out) });
      load();
    } catch (e) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  const pick = (a) => ({ id: a.id, category: a.category, name_tr: a.name_tr,
                         name_en: a.name_en ?? "", what_tr: a.what_tr, what_en: a.what_en ?? "",
                         rule: a.rule, active: a.active, position: a.position });
  const edit = (a) => { setForm(pick(a)); dropPic(); setFlash(null); setError(null); window.scrollTo(0, 0); };
  // A new one in a chosen group, from that group's place in the list.
  const startIn = (category) => {
    setForm({ ...EMPTY_AWARD, category }); dropPic(); setFlash(null); setError(null);
    formTop.current?.scrollIntoView({ block: "start" });
    formTop.current?.querySelector('[data-field="award-name"]')?.focus({ preventScroll: true });
  };

  const remove = async (id) => {
    if (offline) { setFlash({ ok: false, text: t.notSaved }); setAsking(null); return; }
    setBusy(true); setError(null);
    try {
      await admin.removeAward(id);
      setFlash({ ok: true, text: t.awDeleted });
      if (form.id === id) setForm(EMPTY_AWARD);
      load();
    } catch (e) {
      setError(e.message);
    } finally { setBusy(false); setAsking(null); }
  };

  const current = form.id ? data?.awards?.find((a) => a.id === form.id) : null;
  // Every group, the empty ones too, so that adding a medal has a place to start.
  const groups = AWARD_GROUP_CODES.map((code) => ({
    code, awards: (data?.awards ?? []).filter((a) => a.category === code) }));
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || lo)));

  return (
    <div style={S.stack}>
      <section style={S.card}>
        <p style={{ ...S.note, margin: 0 }}>{t.awIntro}</p>
      </section>
      <div style={{ ...S.split, gridTemplateColumns: narrow ? "1fr" : "minmax(0, 1fr) minmax(0, 1fr)" }}>
        {canWrite ? (
          <section style={S.card} data-panel="award-form" ref={formTop}>
            <div style={S.cardHead}>{form.id ? t.awEdit : t.awNew}</div>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.awGroup}</span>
              <select value={form.category} onChange={(e) => set({ category: e.target.value })}
                style={{ ...S.select, marginTop: 0 }} data-field="award-category">
                {AWARD_GROUP_CODES.map((c) => <option key={c} value={c}>{t.awGroups[c]}</option>)}
              </select>
            </label>
            <div style={S.newsDates}>
              <label style={S.newsField}>
                <span style={S.fieldCap}>{t.awName}</span>
                <input value={form.name_tr} onChange={(e) => set({ name_tr: e.target.value })}
                  maxLength={80} style={{ ...S.input, width: "100%", minWidth: 0 }}
                  data-field="award-name" />
              </label>
              <label style={S.newsField}>
                <span style={S.fieldCap}>{t.awNameEn}</span>
                <input value={form.name_en} onChange={(e) => set({ name_en: e.target.value })}
                  maxLength={80} style={{ ...S.input, width: "100%", minWidth: 0 }}
                  data-field="award-name-en" />
              </label>
            </div>

            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.awRule}</span>
              <select value={form.rule.kind} data-field="award-kind"
                onChange={(e) => set({ rule: { kind: e.target.value, ...RULE_START[e.target.value] } })}
                style={{ ...S.select, marginTop: 0 }}>
                {Object.keys(RULE_START).map((k) => <option key={k} value={k}>{t.awKinds[k]}</option>)}
              </select>
            </label>
            <RuleFields t={t} rule={form.rule} setRule={setRule} cases={cases} num={num} />

            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.awWhat}</span>
              <textarea value={form.what_tr} onChange={(e) => set({ what_tr: e.target.value })}
                rows={3} style={{ ...S.textarea, minHeight: 70 }} data-field="award-what" />
              <span style={S.newsCount}>{t.awWhatHint}</span>
            </label>
            <label style={S.newsField}>
              <span style={S.fieldCap}>{t.awWhatEn}</span>
              <textarea value={form.what_en} onChange={(e) => set({ what_en: e.target.value })}
                rows={2} style={{ ...S.textarea, minHeight: 56 }} data-field="award-what-en" />
            </label>
            <div style={S.actions}>
              <button type="button" onClick={suggest} style={S.smallGhost} data-action="award-suggest">
                {t.awSuggest}
              </button>
            </div>

            <label style={{ ...S.newsField, display: "flex", alignItems: "center", gap: 8 }}>
              <input type="checkbox" checked={form.active} data-field="award-active"
                onChange={(e) => set({ active: e.target.checked })} />
              <span style={S.fieldCap}>{t.awActive}</span>
            </label>
            <p style={{ ...S.hint, marginTop: 2 }}>{t.awActiveHint}</p>

            {current ? (
              <AwardPicture t={t} award={current} offline={offline} reload={load} />
            ) : (
              <NewAwardPicture t={t} category={form.category} pic={pic} note={picNote}
                busy={busy} onPick={choosePic} onDrop={dropPic} />
            )}

            {error && <div style={{ ...S.errline, margin: "12px 0 0" }} role="alert">{error}</div>}
            <div style={S.actions}>
              <button onClick={save} disabled={!ready || busy} data-action="award-save"
                style={{ ...S.primary, ...(!ready || busy ? S.disabled : null) }}>
                {busy ? "…" : form.id ? t.awSave : t.awAdd}
              </button>
              {form.id && (
                <button onClick={() => { setForm(EMPTY_AWARD); dropPic(); setError(null); setFlash(null); }}
                  style={S.ghost}>{t.awCancel}</button>
              )}
              {flash && (
                <span style={{ ...S.flash, color: flash.ok ? GOOD : ACCENT }} role="status">
                  {flash.text}
                </span>
              )}
            </div>
          </section>
        ) : (
          <section style={S.card} data-readonly>
            <p style={S.note}>{t.awReadOnly}</p>
          </section>
        )}

        <section style={S.card} data-panel="award-list">
          <div style={S.cardHead}>{t.awList}</div>
          {data === null && <p style={S.hint}>…</p>}
          {data !== null && groups.map((g) => (
            <div key={g.code} data-award-group={g.code}>
              <div style={S.blockLabel}>{t.awGroupsMany[g.code]}</div>
              {g.awards.length === 0 && (
                <div style={S.awEmpty} data-empty-group={g.code}>
                  <span style={S.awEmptyText}>{t.awGroupEmpty}</span>
                  {canWrite && (
                    <button onClick={() => startIn(g.code)} style={S.smallGhost}
                      data-action="award-add-in">
                      {fillIn(t.awAddIn, { group: t.awGroups[g.code] })}
                    </button>
                  )}
                </div>
              )}
              <div style={S.list}>
                {g.awards.map((a) => (
                  <div key={a.id} style={S.newsRow} data-award={a.code}
                    data-active={a.active ? "1" : "0"}>
                    <div style={S.awardTop}>
                      <AwardImage award={asShown(a, lang)} size={44} locked={!a.active} alt="" />
                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={S.rowTop}>
                          <span style={S.newsRowTitle}>{lang === "en" && a.name_en ? a.name_en : a.name_tr}</span>
                          <span style={{ ...S.pill, color: a.active ? GOOD : MUTED,
                                         borderColor: a.active ? GOOD : LINE }}>
                            {a.built_in ? t.awBuiltIn : a.active ? t.awOn : t.awOff}
                          </span>
                        </div>
                        <p style={S.newsRowBody}>{lang === "en" && a.what_en ? a.what_en : a.what_tr}</p>
                        {!a.built_in && (
                          <div style={S.newsRowMeta} data-award-rule>
                            {t.awRuleLabel}: {ruleText(t, a.rule, cases)}
                          </div>
                        )}
                        <div style={S.newsRowMeta}>
                          {fillIn(t.awHolders, { n: a.holders.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB") })}
                          {a.by_hand ? ` · ${fillIn(t.awByHand, { n: a.by_hand })}` : ""}
                        </div>
                      </div>
                    </div>
                    <div style={S.reviewActions}>
                      <button onClick={() => setOpened(opened === a.id ? null : a.id)}
                        style={S.smallGhost} data-action="award-holders"
                        aria-expanded={opened === a.id}>{t.awHoldersBtn}</button>
                      {canWrite && !a.built_in && (
                        <button onClick={() => edit(a)} style={S.smallGhost}
                          data-action="award-edit">{t.awEditBtn}</button>
                      )}
                      {canWrite && !a.built_in && asking !== a.id && (
                        <button onClick={() => (a.holders ? setFlash({ ok: false, text: t.awCantDelete })
                                                          : setAsking(a.id))}
                          style={S.smallGhost} data-action="award-delete">{t.awDeleteBtn}</button>
                      )}
                    </div>
                    {asking === a.id && (
                      <div style={S.confirm}>
                        <p style={S.confirmBody}>{t.awDeleteAsk}</p>
                        <div style={S.actions}>
                          <button onClick={() => remove(a.id)} disabled={busy} style={S.smallPrimary}
                            data-action="award-delete-yes">{t.awDeleteYes}</button>
                          <button onClick={() => setAsking(null)} style={S.smallGhost}>{t.cancel}</button>
                        </div>
                      </div>
                    )}
                    {opened === a.id && (
                      <Holders t={t} lang={lang} award={a} offline={offline} canGrant={canGrant}
                        me={live.who.person_id} onChange={load} />
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </section>
      </div>
    </div>
  );
}

/* The settings of a condition, as its kind asks for them. */
function RuleFields({ t, rule, setRule, cases, num }) {
  const field = (cap, input) => (
    <label style={S.newsField}><span style={S.fieldCap}>{cap}</span>{input}</label>);
  const numberInput = (key, lo, hi, step = 1) => (
    <input type="number" min={lo} max={hi} step={step} value={rule[key]} data-field={`award-${key}`}
      onChange={(e) => setRule({ [key]: step < 1 ? Number(e.target.value)
                                                 : num(e.target.value, lo, hi) })}
      style={{ ...S.input, width: "100%", minWidth: 0 }} />);
  switch (rule.kind) {
    case "cases": return field(t.awCount, numberInput("count", 1, 1000));
    case "case": return (
      <>
        {field(t.awCase, (
          <select value={rule.case_key} onChange={(e) => setRule({ case_key: e.target.value })}
            style={{ ...S.select, marginTop: 0 }} data-field="award-case">
            <option value="">…</option>
            {cases.map((c) => <option key={c.key} value={c.key}>{c.title}</option>)}
          </select>))}
        <label style={{ ...S.newsField, display: "flex", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={!!rule.perfect}
            onChange={(e) => setRule({ perfect: e.target.checked })} data-field="award-perfect" />
          <span style={S.fieldCap}>{t.awPerfect}</span>
        </label>
      </>);
    case "area": return (
      <div style={S.newsDates}>
        {field(t.awArea, (
          <select value={rule.dimension} style={{ ...S.select, marginTop: 0 }} data-field="award-area"
            onChange={(e) => setRule(e.target.value === "any"
              ? { dimension: "any", count: rule.count ?? 3 } : { dimension: e.target.value })}>
            <option value="any">{t.awAnyArea}</option>
            {AWARD_DIMS.map((d) => <option key={d} value={d}>{t.awDims[d]}</option>)}
          </select>))}
        {field(t.awTier, (
          <select value={rule.tier} style={{ ...S.select, marginTop: 0 }} data-field="award-tier"
            onChange={(e) => setRule({ tier: Number(e.target.value) })}>
            {t.awTiers.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
          </select>))}
        {rule.dimension === "any" && field(t.awAreas, numberInput("count", 1, 7))}
      </div>);
    case "level": return field(t.awLevel, (
      <select value={rule.level} style={{ ...S.select, marginTop: 0 }} data-field="award-level"
        onChange={(e) => setRule({ level: Number(e.target.value) })}>
        {[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}. {t.awLevels[n]}</option>)}
      </select>));
    case "streak": return field(t.awWeeks, numberInput("weeks", 2, 52));
    case "calibration": return (
      <div style={S.newsDates}>
        {field(t.awBrier, numberInput("max_brier", 0.01, 0.25, 0.01))}
        {field(t.awAnswers, numberInput("min_answers", 10, 500))}
      </div>);
    case "points": return field(t.awPoints, numberInput("points", 10, 100000));
    default: return null;
  }
}

function AwardPicture({ t, award, offline, reload }) {
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState(null);
  const pick = React.useRef(null);
  const choose = async (file) => {
    if (!file) return;
    if (offline) { setNote({ ok: false, text: t.notSaved }); return; }
    setBusy(true);
    setNote({ ok: true, text: t.picWorking });
    try {
      const blob = await prepareMedal(file, t);
      await admin.setAwardImage(award.id, blob, `${award.code}.${blob.type === "image/webp" ? "webp" : "png"}`);
      setNote({ ok: true, text: t.awPicDone });
      reload();
    } catch (e) {
      setNote({ ok: false, text: e.message });
    } finally {
      setBusy(false);
      if (pick.current) pick.current.value = "";
    }
  };
  const remove = async () => {
    if (offline) { setNote({ ok: false, text: t.notSaved }); return; }
    setBusy(true);
    try {
      await admin.removeAwardImage(award.id);
      setNote({ ok: true, text: t.awPicRemoved });
      reload();
    } catch (e) {
      setNote({ ok: false, text: e.message });
    } finally { setBusy(false); }
  };
  return (
    <div data-panel="award-picture" style={{ marginTop: 12 }}>
      <div style={S.blockLabel}>{t.awPic}</div>
      <div style={S.picRow}>
        <div style={{ ...S.picFrame, width: 112, height: 112, aspectRatio: "auto" }}>
          <AwardImage award={award} size={96} alt="" />
        </div>
        <div style={S.picSide}>
          <div style={S.picActions}>
            <label style={{ ...S.fileLabel, ...(busy ? S.disabled : null) }} data-file>
              <input ref={pick} type="file" accept="image/png,image/jpeg,image/webp"
                onChange={(e) => choose(e.target.files?.[0])} style={S.fileInput}
                disabled={busy} data-field="award-picture" />
              {award.image ? t.awPicReplace : t.awPicUpload}
            </label>
            {award.image && (
              <button onClick={remove} disabled={busy} style={S.smallGhost}
                data-action="award-picture-remove">{t.awPicRemove}</button>
            )}
          </div>
          <p style={S.hint}>{t.awPicHint}</p>
          {note && (
            <p style={{ ...S.hint, color: note.ok ? GOOD : ACCENT }} role="status">{note.text}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* The picture of a mark or medal not added yet: chosen and redrawn here,
   uploaded once it is added. Without one, its group's picture stands in. */
function NewAwardPicture({ t, category, pic, note, busy, onPick, onDrop }) {
  const input = React.useRef(null);
  return (
    <div data-panel="award-picture-new" style={{ marginTop: 12 }}>
      <div style={S.blockLabel}>{t.awPic}</div>
      <div style={S.picRow}>
        <div style={{ ...S.picFrame, width: 112, height: 112, aspectRatio: "auto" }}>
          {pic
            ? <img src={pic.url} width={96} height={96} alt="" data-chosen-picture
                style={{ display: "block", width: 96, height: 96, objectFit: "contain" }} />
            : <AwardImage award={{ code: "new", category }} size={96} alt="" />}
        </div>
        <div style={S.picSide}>
          <div style={S.picActions}>
            <label style={{ ...S.fileLabel, ...(busy ? S.disabled : null) }} data-file>
              <input ref={input} type="file" accept="image/png,image/jpeg,image/webp"
                onChange={(e) => { onPick(e.target.files?.[0]); e.target.value = ""; }}
                style={S.fileInput} disabled={busy} data-field="award-picture-new" />
              {pic ? t.awPicChange : t.awPicChoose}
            </label>
            {pic && (
              <button onClick={onDrop} disabled={busy} style={S.smallGhost}
                data-action="award-picture-drop">{t.awPicDrop}</button>
            )}
          </div>
          <p style={S.hint}>{t.awPicHint} {t.awPicWith}</p>
          {note && (
            <p style={{ ...S.hint, color: note.ok ? GOOD : ACCENT }} role="status">{note.text}</p>
          )}
        </div>
      </div>
    </div>
  );
}

/* Who holds a mark or medal, and giving or taking back by hand. */
function Holders({ t, lang, award, offline, canGrant, me, onChange }) {
  const [list, setList] = useState(null);
  const [q, setQ] = useState("");
  const [found, setFound] = useState([]);
  const [note, setNote] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = React.useCallback(async () => {
    if (offline) { setList({ total: 0, holders: [] }); return; }
    try { setList(await admin.holders(award.id)); }
    catch (e) { setNote({ ok: false, text: e.message }); setList({ total: 0, holders: [] }); }
  }, [award.id, offline]);
  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (offline || q.trim().length < 2) { setFound([]); return undefined; }
    const timer = setTimeout(async () => {
      try { setFound((await admin.people({ q: q.trim(), limit: 8 })).items ?? []); }
      catch { setFound([]); }
    }, 300);
    return () => clearTimeout(timer);
  }, [q, offline]);

  const act = async (work, said) => {
    setBusy(true); setNote(null);
    try { await work(); setNote({ ok: true, text: said }); await load(); onChange(); }
    catch (e) { setNote({ ok: false, text: e.message }); }
    finally { setBusy(false); }
  };
  const held = new Set((list?.holders ?? []).map((h) => h.person_id));
  const mayGive = canGrant && !award.built_in && award.active;

  return (
    <div style={S.holders} data-panel="award-holders">
      {list === null && <p style={S.hint}>…</p>}
      {list?.holders?.length === 0 && <p style={S.hint}>{t.awNoHolders}</p>}
      {(list?.holders ?? []).map((h) => (
        <div key={h.person_id} style={S.holderRow} data-holder={h.person_id}>
          <Avatar code={h.avatar} label={h.username ?? h.name ?? "?"} size={28} />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={S.holderName}>{h.name ?? h.username ?? `#${h.person_id}`}
              {h.username && h.name ? <span style={S.mono}> @{h.username}</span> : null}</div>
            <div style={S.newsRowMeta}>
              {stamp(lang, h.earned_at)} · {h.by_hand ? t.awGiven
                : h.case_key ? fillIn(t.awWithCase, { c: h.case_key }) : ""}
            </div>
          </div>
          {canGrant && h.by_hand && h.person_id !== me && (
            <button style={S.smallGhost} disabled={busy} data-action="award-revoke"
              onClick={() => act(() => admin.revoke(award.id, h.person_id), t.awRevoked)}>
              {t.awRevoke}
            </button>
          )}
        </div>
      ))}
      {list && list.total > list.holders.length && (
        <p style={S.hint}>{fillIn(t.awMore, { n: list.holders.length })}</p>
      )}
      {award.built_in ? (
        <p style={S.hint}>{t.awBuiltInNote}</p>
      ) : !canGrant ? (
        <p style={S.hint}>{t.awGrantOnlyFull}</p>
      ) : mayGive && (
        <div style={{ marginTop: 8 }}>
          <div style={S.blockLabel}>{t.awGrantHead}</div>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.awGrantFind}
            style={{ ...S.input, width: "100%", minWidth: 0 }} data-field="award-grant-find" />
          {found.filter((p) => !held.has(p.person_id) && p.person_id !== me).map((p) => (
            <div key={p.person_id} style={S.holderRow} data-candidate={p.person_id}>
              <Avatar code={p.avatar} label={p.username ?? p.name ?? "?"} size={28} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={S.holderName}>{p.name}{p.username ? <span style={S.mono}> @{p.username}</span> : null}</div>
              </div>
              <button style={S.smallPrimary} disabled={busy} data-action="award-grant"
                onClick={() => act(() => admin.grant(award.id, p.person_id), t.awGranted)}>
                {t.awGrantBtn}
              </button>
            </div>
          ))}
        </div>
      )}
      {note && <p style={{ ...S.hint, color: note.ok ? GOOD : ACCENT }} role="status">{note.text}</p>}
    </div>
  );
}

/* --------------------------------- answers -------------------------------- */

const SAMPLE_REVEAL = {
  rule: { min_answers: 30, min_share: 0.6 },
  cases: [
    { key: "2026-W34-fabricated-citation", title: "Var Olmayan Kaynak", open: true,
      reason: "closed", finished: 412, reach: 4392, share: 0.094 },
    { key: "core-01-family-health-query", title: "Annenin Tahlil Sonucu", open: true,
      reason: "saturation", finished: 2840, reach: 4392, share: 0.647 },
    { key: "2026-W35-voice-clone", title: "Sesi Tanıdık Gelen Arama", open: false,
      reason: null, finished: 0, reach: 4392, share: 0 },
    { key: "core-03-confident-and-wrong", title: "Emin Ama Yanlış", open: false,
      reason: "held", finished: 1904, reach: 4392, share: 0.434 },
  ],
};

function Answers({ t, narrow, offline }) {
  const [data, setData] = useState(null);
  const [minAnswers, setMinAnswers] = useState("");
  const [minShare, setMinShare] = useState("");
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(null);

  const load = React.useCallback(async () => {
    let d = SAMPLE_REVEAL;
    if (!offline) {
      try { d = await admin.reveal(); } catch (e) { setFlash(e.message); }
    }
    setData(d);
    setMinAnswers(String(d.rule.min_answers));
    setMinShare(String(Math.round(d.rule.min_share * 1000) / 10));
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  if (!data) return null;
  const rule = data.rule;
  const needed = (c) => Math.max(rule.min_answers, Math.ceil(rule.min_share * c.reach));
  const ruleValid = Number(minAnswers) >= 1 && Number(minShare) > 0 && Number(minShare) <= 100;

  const saveRule = async () => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy("rule");
    try {
      await admin.revealRule(Math.round(Number(minAnswers)), Number(minShare) / 100);
      setFlash(t.ruleSaved);
      await load();
    } catch (e) { setFlash(e.message); }
    finally { setBusy(null); }
  };
  const flip = async (key, open) => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(key);
    try { await admin.revealSwitch(key, open); await load(); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(null); }
  };

  const ordered = [...data.cases].sort((a, b) =>
    (a.open - b.open) || ((b.finished / Math.max(1, needed(b))) - (a.finished / Math.max(1, needed(a)))));
  return (
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <section style={S.card}>
        <div style={S.cardHead}>{t.ruleHead}</div>
        <p style={S.note}>{t.ruleWhat}</p>
        <div style={S.ruleForm}>
          <label style={S.ruleField}>
            <span style={S.ruleCap}>{t.minAnswers}</span>
            <input type="number" min="1" step="1" value={minAnswers}
              onChange={(e) => setMinAnswers(e.target.value)} style={S.input}
              data-field="min-answers" />
          </label>
          <label style={S.ruleField}>
            <span style={S.ruleCap}>{t.minShare}</span>
            <input type="number" min="1" max="100" step="1" value={minShare}
              onChange={(e) => setMinShare(e.target.value)} style={S.input}
              data-field="min-share" />
          </label>
        </div>
        <div style={S.actions}>
          <button onClick={saveRule} disabled={!ruleValid || busy === "rule"}
            style={{ ...S.primary, ...(!ruleValid || busy === "rule" ? S.disabled : null) }}
            data-action="save-rule">
            {t.saveRule}
          </button>
          {flash && <span style={S.flash} role="status">{flash}</span>}
        </div>
      </section>

      <section style={S.card}>
        <div style={S.cardHead}>{t.revealCases}</div>
        <div style={{ display: "grid", gap: 6 }}>
          {ordered.map((c) => {
            const need = needed(c);
            const share = Math.min(1, need ? c.finished / need : 1);
            const state = c.reason ?? "none";
            return (
              <div key={c.key} data-reveal-case={c.key}
                style={{ ...S.revealRow, ...(narrow ? { gridTemplateColumns: "1fr" } : null) }}>
                <div style={S.revealMain}>
                  <div style={S.caseTitle} data-user-content>{c.title}</div>
                  <div style={S.caseMeta}>{c.key}</div>
                </div>
                <div style={S.revealMeter}>
                  <span style={S.barTrack}>
                    <span style={{ ...S.barFill, width: `${Math.round(share * 100)}%`,
                                   background: c.open ? GOOD : ACCENT }} />
                  </span>
                  <span style={S.revealNums}>
                    {t.finishedOf.replace("{f}", c.finished).replace("{r}", c.reach)}
                  </span>
                </div>
                <span style={{ ...S.pill, color: c.open ? GOOD : state === "held" ? ACCENT : MUTED,
                               borderColor: c.open ? GOOD : state === "held" ? ACCENT : LINE }}>
                  {t.revealState[state]}
                </span>
                <div style={S.reviewActions}>
                  {!c.open && (
                    <button onClick={() => flip(c.key, true)} disabled={busy === c.key}
                      style={S.smallPrimary}>{t.openNow}</button>
                  )}
                  {state !== "held" && (
                    <button onClick={() => flip(c.key, false)} disabled={busy === c.key}
                      style={S.smallGhost}>{t.holdClosed}</button>
                  )}
                  {(state === "held" || state === "manual") && (
                    <button onClick={() => flip(c.key, null)} disabled={busy === c.key}
                      style={S.smallGhost}>{t.backToRule}</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function StatusPill({ t, status }) {
  const tone = { live: GOOD, scheduled: WARN, archived: MUTED };
  const colour = tone[status] ?? MUTED;
  const label = t.status[status] ?? status;
  return <span style={{ ...S.pill, color: inkOf(colour), borderColor: colour }}>{label}</span>;
}

/* --------------------------------- review --------------------------------- */

function Review({ t, lang, live, offline, reload }) {
  const [items, setItems] = useState(live.review);
  const [busy, setBusy] = useState(null);
  const [unitFor, setUnitFor] = useState({});
  const [voiding, setVoiding] = useState(null);     // the item whose attempt is being set aside
  const [reason, setReason] = useState("");
  const [flash, setFlash] = useState(null);
  const canJudge = live.who.can_suspend;
  useEffect(() => { setItems(live.review); }, [live.review]);

  const close = async (id, action, note = null) => {
    // The row leaves the queue only once the server confirms, so a failed
    // request keeps it in place.
    if (offline) { setItems((x) => x.filter((i) => i.id !== id)); return; }
    setBusy(id); setFlash(null);
    try {
      const r = await admin.resolve(id, action, note, unitFor[id] ? Number(unitFor[id]) : null);
      setItems((x) => x.filter((i) => i.id !== id));
      if (action === "void") {
        const item = items.find((x) => x.id === id);
        setVoiding(null); setReason("");
        setFlash(t.voidDone.replace("{title}", item?.fast?.title ?? r?.case_key ?? "")
          .replace("{points}", num(r?.points ?? 0, lang)));
      }
      reload();
    } catch (e) {
      // Kept in place; a refusal to set an attempt aside says why.
      if (action === "void") setFlash(e.message);
    }
    finally { setBusy(null); }
  };
  return (
    <section style={S.card}>
      <div style={S.cardHead}>
        {t.queue}<span style={S.mono}> · {items.length} {t.inQueue}</span>
      </div>
      <p style={S.note}>{t.queueNote}</p>
      {flash && <p style={S.flash} role="status">{flash}</p>}
      {items.length === 0 && <p style={S.hint}>{t.empty}</p>}
      <div style={S.list}>
        {items.map((i) => (
          <div key={i.id} style={{ ...S.reviewRow, flexWrap: "wrap" }} data-review={i.reason}>
            <div style={S.reviewMain}>
              <div style={S.rowTop}>
                <span style={S.reviewName} data-user-content>{i.name ?? "—"}</span>
                <span style={{ ...S.pill,
                               color: REASON_TONE[i.reason] ?? ACCENT,
                               borderColor: REASON_TONE[i.reason] ?? ACCENT }}>
                  {t.reasons[i.reason] ?? i.reason}
                </span>
              </div>
              <div style={S.reviewMeta}>
                {i.unit ?? "—"} · {t.roles[i.role] ?? i.role} ·{" "}
                {i.days === 0 ? t.today
                  : i.days ? plural(t, "daysAgo", i.days).replace("{n}", i.days)
                  : i.opened_at ? new Date(i.opened_at).toLocaleDateString(
                    t === L.en ? "en-GB" : "tr-TR") : ""}
              </div>
              {i.fast ? (
                <div style={S.reviewDetail} data-fast>
                  <span data-user-content>{i.fast.title}</span>
                  {" · "}
                  {t.fastLine.replace("{time}", duration(i.fast.seconds, lang))
                    .replace("{minutes}", Math.round((i.fast.expected ?? 0) / 60))
                    .replace("{right}", i.fast.right).replace("{steps}", i.fast.steps)}
                </div>
              ) : <div style={S.reviewDetail}>{i.detail}</div>}
            </div>
            {i.reason === "fast_finish" ? (
              <div style={S.reviewActions}>
                {canJudge && i.attempt_id && (
                  <button onClick={() => { setVoiding(voiding === i.id ? null : i.id); setReason(""); }}
                    disabled={busy === i.id} style={S.smallPrimary} data-action="void-open">
                    {t.voidAction}
                  </button>
                )}
                <button onClick={() => close(i.id, "dismiss")} disabled={busy === i.id}
                  style={S.smallGhost} data-action="fast-fine">{t.fastFine}</button>
              </div>
            ) : (
            <div style={S.reviewActions}>
              {i.reason === "unit_change" && (
                <select style={S.selectSmall} value={unitFor[i.id] ?? ""}
                  onChange={(e) => setUnitFor((m) => ({ ...m, [i.id]: e.target.value }))}>
                  <option value="">{t.moveTo}…</option>
                  {live.units.filter((u) => u.selectable).map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              )}
              <button onClick={() => close(i.id, "resolve")} disabled={busy === i.id}
                style={S.smallPrimary}>{t.resolve}</button>
              <button onClick={() => close(i.id, "dismiss")} disabled={busy === i.id}
                style={S.smallGhost}>{t.dismiss}</button>
            </div>
            )}
            {voiding === i.id && (
              <div style={{ ...S.confirm, flexBasis: "100%" }} data-form="void">
                <div style={S.confirmTitle}>{t.voidAction}</div>
                <p style={S.confirmBody}>{t.voidWhat}</p>
                <div style={S.fieldCap}>{t.voidWhich}</div>
                <div style={S.attemptChosen} data-which>
                  <span style={S.attemptTitle}>
                    <span data-user-content>{i.name ?? "—"}</span>
                    {" · "}<span data-user-content>{i.fast?.title ?? "—"}</span>
                  </span>
                  <span style={S.attemptMeta}>
                    {attemptFacts(t, lang, { finished_at: i.opened_at, seconds: i.fast?.seconds,
                                             steps: i.fast?.steps, right: i.fast?.right })}
                  </span>
                </div>
                <label style={S.fieldCap}>{t.voidReason}</label>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2}
                  maxLength={500} style={S.textarea} data-field="void-reason" />
                <div style={S.reviewActions}>
                  <button onClick={() => close(i.id, "void", reason.trim())}
                    disabled={busy === i.id || reason.trim().length < 5}
                    style={{ ...S.smallPrimary,
                             ...(busy === i.id || reason.trim().length < 5 ? S.disabled : null) }}
                    data-action="void-confirm">{t.voidConfirm}</button>
                  <button onClick={() => setVoiding(null)} style={S.smallGhost}>{t.cancel}</button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* One attempt as the panel names it before setting it aside: when it ended,
   and, on the review list, how long it took and how many steps were right. */
function attemptFacts(t, lang, a) {
  const parts = a.finished_at
    ? [t.attemptEnded.replace("{date}", stamp(lang, a.finished_at, true))]
    : [t.attemptStarted.replace("{date}", stamp(lang, a.started_at, true)), t.attemptUnfinished];
  if (a.seconds != null) parts.push(t.attemptTook.replace("{time}", duration(a.seconds, lang)));
  if (a.steps != null) {
    parts.push(t.attemptRight.replace("{right}", a.right).replace("{steps}", a.steps));
  }
  if (a.points != null) parts.push(`${num(a.points, lang)} ${t.pointsShort}`);
  return parts.join(" · ");
}

/* A length of time as minutes and seconds: "1 dk 12 sn", "1 min 12 s". */
function duration(seconds, lang) {
  const total = Math.max(1, Math.round(seconds ?? 0));
  const m = Math.floor(total / 60), sec = total % 60;
  const [mu, su] = lang === "en" ? ["min", "s"] : ["dk", "sn"];
  return m ? `${m} ${mu}${sec ? ` ${sec} ${su}` : ""}` : `${sec} ${su}`;
}

/* A number as the interface writes it: 12,5 or 12.5. */
function num(x, lang) {
  const text = String(Math.round(Number(x) * 10) / 10);
  return lang === "en" ? text : text.replace(".", ",");
}

/* --------------------------------- people --------------------------------- */

/* What a person writes about themselves is read here before anyone else sees
   it, and an account that is misused is suspended here. A person's first
   profile is already in use while it waits; approving it makes it public. A
   later change waits while the approved profile stays. Everyone with an
   account is listed here as well, with their address for a full
   administrator, who can also edit a profile directly. */

const PROFILE_ROWS = ["given_name", "family_name", "title", "username", "unit", "extra_units",
                      "role", "bio"];

/* An extra unit as a line names it: "Faculty / Department", and "closed". */
function extraName(t, x) {
  return [x.faculty, x.department].filter(Boolean).join(" / ")
    + (x.closed ? ` (${t.pfExtraClosed})` : "");
}

function profileValue(t, row, field) {
  if (!row) return "";
  if (field === "unit") return [row.faculty, row.department].filter(Boolean).join(" / ");
  if (field === "extra_units") return (row.extra_units ?? []).map((x) => extraName(t, x)).join("; ");
  if (field === "role") return t.roles[row.role] ?? row.role ?? "";
  return row[field] ?? "";
}

function stamp(lang, iso, withTime = false) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return withTime
    ? d.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB", { dateStyle: "medium", timeStyle: "short" })
    : d.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-GB", { dateStyle: "medium" });
}

function People({ t, lang, live, offline, onCount, onMail }) {
  // A suspension started or lifted in one card shows in the other too, a
  // decision in the queue shows in the list, and an edit in the list closes
  // what was waiting in the queue.
  const [version, setVersion] = useState(0);
  const [queueVersion, setQueueVersion] = useState(0);
  const changed = () => setVersion((v) => v + 1);
  return (
    <div style={S.stack}>
      <ProfileQueue t={t} lang={lang} live={live} offline={offline} onCount={onCount}
        version={queueVersion} onDecided={changed} />
      <FindPerson t={t} lang={lang} live={live} offline={offline} version={version}
        onChange={changed} onEdited={() => setQueueVersion((v) => v + 1)} onMail={onMail} />
      <SuspendedList t={t} lang={lang} live={live} offline={offline} version={version}
        onChange={changed} />
    </div>
  );
}

function ProfileQueue({ t, lang, live, offline, onCount, version, onDecided }) {
  const [items, setItems] = useState(live.peopleQueue.items ?? []);
  const [recent, setRecent] = useState(null);
  const [busy, setBusy] = useState(null);
  const [rejecting, setRejecting] = useState(null);     // the item being turned down
  const [reason, setReason] = useState("");
  const [error, setError] = useState(null);
  useEffect(() => { setItems(live.peopleQueue.items ?? []); }, [live.peopleQueue]);
  // An edit in the list closes the change that was waiting for that person.
  useEffect(() => {
    if (!version || offline) return undefined;
    let off = false;
    admin.profileChanges("pending").then((fresh) => {
      if (!off) { setItems(fresh.items); onCount?.(fresh.waiting); }
    }).catch(() => {});
    return () => { off = true; };
  }, [version]);
  const canDecide = live.who.can_write;

  const decide = async (item, action) => {
    setError(null);
    if (offline) {
      setItems((x) => x.filter((i) => i.id !== item.id));
      onCount?.(Math.max(0, items.length - 1));
      return;
    }
    setBusy(item.id);
    try {
      await admin.decideProfile(item.id, action, action === "reject" ? reason.trim() : null);
      const fresh = await admin.profileChanges("pending");
      setItems(fresh.items); onCount?.(fresh.waiting);
      setRejecting(null); setReason("");
      onDecided?.();
      if (recent) setRecent((await admin.profileChanges("decided")).items);
    } catch (e) {
      setError(e.message);
    } finally { setBusy(null); }
  };

  const toggleRecent = async () => {
    if (recent) { setRecent(null); return; }
    if (offline) { setRecent(SAMPLE_PEOPLE.decided); return; }
    try { setRecent((await admin.profileChanges("decided")).items); }
    catch (e) { setError(e.message); }
  };

  return (
    <section style={S.card} data-card="profile-queue">
      <div style={S.headRow}>
        <div style={{ ...S.cardHead, marginBottom: 0 }}>
          {t.pqHead}<span style={S.mono}> · {plural(t, "pqWaiting", items.length).replace("{n}", items.length)}</span>
        </div>
        <button onClick={toggleRecent} style={S.linkBtn}>
          {recent ? t.pqHideRecent : t.pqRecent}
        </button>
      </div>
      <p style={S.note}>{t.pqNote}</p>
      {!canDecide && <p style={S.hint}>{t.pqReadOnly}</p>}
      {error && <div style={S.errline} role="alert">{error}</div>}
      {items.length === 0 && <p style={S.hint}>{t.pqEmpty}</p>}
      <div style={S.list}>
        {items.map((item) => (
          <ChangeRow key={item.id} t={t} lang={lang} item={item}>
            {item.own ? (
              <p style={S.hint}>{t.pqOwn}</p>
            ) : canDecide && (
              <>
                {rejecting === item.id ? (
                  <div style={S.decideBox}>
                    <label style={S.fieldCap}>{t.pqReason}</label>
                    <textarea value={reason} onChange={(e) => setReason(e.target.value)}
                      rows={2} maxLength={500} style={S.textarea} data-field="reject-reason" />
                    <div style={S.reviewActions}>
                      <button onClick={() => decide(item, "reject")}
                        disabled={busy === item.id || reason.trim().length < 5}
                        style={{ ...S.smallPrimary,
                                 ...(busy === item.id || reason.trim().length < 5 ? S.disabled : null) }}>
                        {t.pqSendReject}
                      </button>
                      <button onClick={() => { setRejecting(null); setReason(""); }}
                        style={S.smallGhost}>{t.cancel}</button>
                    </div>
                  </div>
                ) : (
                  <div style={S.reviewActions}>
                    <button onClick={() => decide(item, "approve")} disabled={busy === item.id}
                      style={S.smallPrimary} data-action="approve">{t.pqApprove}</button>
                    <button onClick={() => { setRejecting(item.id); setReason(""); }}
                      disabled={busy === item.id} style={S.smallGhost}
                      data-action="reject">{t.pqReject}</button>
                  </div>
                )}
              </>
            )}
          </ChangeRow>
        ))}
      </div>
      {recent && (
        <>
          <div style={S.blockLabel}>{t.pqRecent}</div>
          {recent.length === 0 && <p style={S.hint}>{t.pqRecentNone}</p>}
          <div style={S.list}>
            {recent.map((item) => (
              <ChangeRow key={item.id} t={t} lang={lang} item={item} decided />
            ))}
          </div>
        </>
      )}
    </section>
  );
}

/* One change: who, what differs, and what the checks noticed. */
const OWN_WORDS = ["given_name", "family_name", "username", "bio"];

function ChangeRow({ t, lang, item, decided, children }) {
  const after = item.after ?? {};
  const changed = new Set((item.fields ?? []).map((f) => (f === "unit_id" ? "unit" : f)));
  const rows = item.first || decided
    ? PROFILE_ROWS.filter((f) => profileValue(t, after, f))
    : PROFILE_ROWS.filter((f) => changed.has(f));
  const name = [after.given_name, after.family_name].filter(Boolean).join(" ");
  return (
    <div style={S.changeRow} data-change={item.id}>
      <div style={S.whoTop}>
        <span style={S.reviewName} data-user-content>{name || "—"}</span>
        <span style={S.mono} data-user-content>@{after.username}</span>
        <span style={{ ...S.pill, marginLeft: "auto", color: item.first ? ACCENT : GOOD,
                       borderColor: item.first ? ACCENT : GOOD }}>
          {item.first ? t.pqFirst : t.pqChange}
        </span>
        {decided && (
          <span style={{ ...S.pill, color: item.state === "approved" ? GOOD : ACCENT,
                         borderColor: item.state === "approved" ? GOOD : ACCENT }}>
            {t.changeStates[item.state] ?? item.state}
          </span>
        )}
      </div>
      {item.email && <div style={S.email} data-user-content data-email>{item.email}</div>}
      <div style={S.reviewMeta}>
        {t.roles[after.role] ?? after.role} · {stamp(lang, item.submitted_at, true)}
        {item.person?.rejected_before > 0 && !decided
          ? ` · ${plural(t, "pqRejectedBefore", item.person.rejected_before).replace("{n}", item.person.rejected_before)}` : ""}
        {decided && item.decided_by ? ` · ${t.pqBy.replace("{who}", item.decided_by)}` : ""}
      </div>
      <table style={S.diff}>
        {!item.first && !decided && (
          <thead>
            <tr><th style={S.th} /><th style={S.th}>{t.pqNow}</th><th style={S.th}>{t.pqNew}</th></tr>
          </thead>
        )}
        <tbody>
          {rows.map((f) => {
            // What the person wrote is shown as they wrote it.
            const own = OWN_WORDS.includes(f) || undefined;
            return (
              <tr key={f} data-field={f}>
                <th scope="row" style={S.diffField}>{t.pqFields[f]}</th>
                {!item.first && !decided && (
                  <td style={{ ...S.td, ...S.diffOld }} data-user-content={own}>
                    {profileValue(t, item.before, f) || "—"}
                  </td>
                )}
                <td style={{ ...S.td, ...(changed.has(f) && !item.first ? S.diffNew : null) }}
                  data-user-content={own}>
                  {profileValue(t, after, f) || "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {(item.warnings ?? []).length > 0 && (
        <div style={S.warnList}>
          {item.warnings.map((w, i) => (
            <span key={i} style={S.warnChip} data-warning={w.code}>
              {t.pqWarns[w.code] ?? w.code}
              {w.detail && w.code === "word" ? `: ${w.detail}` : ""}
              {w.detail && w.code === "role_change"
                ? `: ${w.detail.split(">").map((r) => t.roles[r] ?? r).join(" → ")}` : ""}
            </span>
          ))}
        </div>
      )}
      {decided && item.reason && <div style={S.reviewDetail} data-user-content>“{item.reason}”</div>}
      {children}
    </div>
  );
}

function PersonLine({ t, p }) {
  const title = p.role === "student" ? null : (p.title_label ?? t.pfTitleNone);
  return (
    <div style={S.personLine}>
      <Avatar code={p.avatar} label={p.name || p.username} size={36} />
      <div style={{ minWidth: 0, display: "grid", gap: 2 }}>
        <div style={S.whoTop}>
          <span style={S.reviewName} data-user-content>{p.name || "—"}</span>
          {p.username && <span style={S.mono} data-user-content>@{p.username}</span>}
        </div>
        {p.email && <div style={S.email} data-user-content data-email>{p.email}</div>}
        <div style={S.reviewMeta}>
          {t.roles[p.role] ?? p.role}
          {title && <> · <span data-title={p.title ?? "none"}>{title}</span></>}
          {p.faculty ? ` · ${[p.faculty, p.department].filter(Boolean).join(" / ")}` : ""}
        </div>
        {p.extra_units?.length > 0 && (
          <div style={S.reviewMeta} data-extra-units={p.extra_units.length} title={t.pfExtraNote}>
            {p.role === "student" ? t.pfExtraStudent : t.pfExtraStaff}:{" "}
            {p.extra_units.map((x) => extraName(t, x)).join("; ")}
          </div>
        )}
        <div style={S.chips}>
          {p.admin ? <span style={{ ...S.pill, color: TEXT, borderColor: LINE }}>{t.pfAdmin}</span>
            : p.staff && <span style={{ ...S.pill, color: TEXT, borderColor: LINE }}>{t.pfAuthor}</span>}
          {p.suspension && (
            <span style={{ ...S.pill, color: ACCENT, borderColor: ACCENT }}>{t.pfSuspended}</span>
          )}
          {p.status === "closed" && (
            <span style={{ ...S.pill, color: MUTED, borderColor: LINE }}>{t.pfClosed}</span>
          )}
          <span style={{ ...S.pill, color: p.approved ? GOOD : WARN_TEXT,
                         borderColor: p.approved ? GOOD : WARN }}>
            {p.approved ? t.pfApproved : (p.username ? t.pfUnapproved : t.pfIncomplete)}
          </span>
          {p.waiting && <span style={{ ...S.pill, color: WARN_TEXT, borderColor: WARN }}>{t.pfWaiting}</span>}
        </div>
      </div>
    </div>
  );
}

const PEOPLE_PAGE = 25;
const PEOPLE_ROLES = ["student", "academic", "admin_staff"];

/* Offline, the sample people answer the questions the server would. */
function samplePeople({ q = "", role = "", title = "", state = "" }) {
  const needle = q.trim().toLocaleLowerCase("tr");
  const items = SAMPLE_PEOPLE.people.filter((p) =>
    (!needle || `${p.name} ${p.username} ${p.email ?? ""}`.toLocaleLowerCase("tr").includes(needle))
    && (!role || p.role === role)
    && (!title || (title === "none" ? p.role !== "student" && !p.title : p.title === title))
    && (!state || (state === "approved" ? p.approved
                   : state === "unapproved" ? !p.approved && Boolean(p.username)
                   : state === "incomplete" ? !p.username
                   : state === "waiting" ? p.waiting : Boolean(p.suspension))));
  return { items, total: items.length };
}

/* Everyone with an account, the newest first, narrowed by a search and by
   role, title and the state of the profile. A full administrator sees each
   address and can edit a profile here; everyone can open a person's history. */
function FindPerson({ t, lang, live, offline, version, onChange, onEdited, onMail }) {
  const [q, setQ] = useState("");
  const [asked, setAsked] = useState("");          // the search the list is for
  const [filters, setFilters] = useState({ role: "", title: "", state: "" });
  const [list, setList] = useState(null);          // { items, total }
  const [options, setOptions] = useState(null);    // the titles and units a profile can hold
  const [open, setOpen] = useState(null);          // { id, mode: "suspend" | "lift" | "void" | "history" | "edit" }
  const [days, setDays] = useState(7);
  const [reason, setReason] = useState("");
  const [note, setNote] = useState("");
  const [history, setHistory] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const [edited, setEdited] = useState(null);      // the person whose profile was just edited
  const [caseKey, setCaseKey] = useState("");
  const [attempts, setAttempts] = useState(null);  // the person's attempts, for setting one aside
  const canSuspend = live.who.can_suspend;
  const canManage = live.who.can_manage_people;
  const canMail = Boolean(live.who.can_send_mail && onMail);

  const page = (query, f, offset) => (offline
    ? Promise.resolve(samplePeople({ q: query, ...f }))
    : admin.people({ q: query, ...f, offset, limit: PEOPLE_PAGE }));

  const load = async (query, f) => {
    setError(null);
    try { setList(await page(query, f, 0)); }
    catch (e) { setError(e.message); }
  };

  // A suspension started or lifted elsewhere on the tab shows here too.
  useEffect(() => { load(asked, filters); }, [version]);
  useEffect(() => {
    if (offline) { setOptions(SAMPLE_PROFILE_OPTIONS); return undefined; }
    let off = false;
    admin.profileOptions().then((o) => { if (!off) setOptions(o); }).catch(() => {});
    return () => { off = true; };
  }, [offline]);

  const search = () => {
    const query = q.trim();
    if (query.length === 1) return;
    setOpen(null); setDone(null); setEdited(null); setAsked(query);
    load(query, filters);
  };

  const filter = (key, value) => {
    const next = { ...filters, [key]: value };
    setFilters(next); setOpen(null); setDone(null); setEdited(null);
    load(asked, next);
  };

  const showMore = async () => {
    setBusy(true);
    try {
      const more = await page(asked, filters, list.items.length);
      setList((l) => ({ ...more, items: [...l.items, ...more.items] }));
    } catch (e) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  const loadHistory = async (p) => {
    setHistory(null);
    if (offline) { setHistory({ suspensions: [], changes: [], voids: [] }); return; }
    try { setHistory(await admin.person(p.person_id)); }
    catch (e) { setError(e.message); }
  };

  const loadAttempts = async (p) => {
    setAttempts(null);
    if (offline) { setAttempts(sampleAttempts(live.cases)); return; }
    try { setAttempts((await admin.personAttempts(p.person_id)).attempts ?? []); }
    catch (e) { setError(e.message); setAttempts([]); }
  };

  const openPanel = async (p, mode) => {
    setError(null); setDone(null); setEdited(null);
    setReason(""); setNote(""); setDays(7); setCaseKey("");
    if (open?.id === p.person_id && open.mode === mode) { setOpen(null); return; }
    setOpen({ id: p.person_id, mode });
    if (mode === "history") await loadHistory(p);
    if (mode === "void") await loadAttempts(p);
  };

  const act = async (p) => {
    setBusy(true); setError(null); setDone(null);
    try {
      if (!offline) {
        if (open.mode === "suspend") await admin.suspend(p.person_id, days, reason.trim(), note.trim());
        else if (open.mode === "void") {
          const r = await admin.voidAttempt(p.person_id, caseKey, reason.trim());
          const title = attempts?.find((a) => a.case_key === caseKey)?.title ?? caseKey;
          setDone(t.voidDone.replace("{title}", title).replace("{points}", num(r.points ?? 0, lang)));
        } else await admin.lift(p.person_id, note.trim());
        onChange?.();
      }
      setOpen(null);
    } catch (e) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  const restore = async (p, v) => {
    setBusy(true); setError(null); setDone(null);
    try {
      if (!offline) await admin.restoreAttempt(p.person_id, v.case_key, null);
      setDone(t.restored);
      await loadHistory(p);
    } catch (e) {
      setError(e.message);
    } finally { setBusy(false); }
  };

  const afterEdit = (person, closedWaiting) => {
    setList((l) => ({ ...l, items: l.items.map((x) => (x.person_id === person.person_id ? person : x)) }));
    setOpen(null); setEdited(person.person_id);
    if (closedWaiting) onEdited?.();
  };

  const found = list?.items ?? [];
  const titles = options?.titles ?? [];
  return (
    <section style={S.card} data-card="find-person">
      <div style={S.cardHead}>
        {t.pfHead}
        {list && (
          <span style={S.mono} data-total={list.total}>
            {" · "}{plural(t, "pfCount", list.total)
              .replace("{n}", list.total.toLocaleString(lang === "en" ? "en-GB" : "tr-TR"))}
          </span>
        )}
      </div>
      <p style={S.hint}>{t.pfWhat}</p>
      <form style={S.domainForm} onSubmit={(e) => { e.preventDefault(); search(); }}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.pfPlaceholder}
          style={S.input} data-field="people-q" />
        <button type="submit" style={S.ghost} disabled={q.trim().length === 1}>{t.pfSearch}</button>
      </form>
      <div style={S.filterRow}>
        <label style={S.filterField}>
          <span style={S.filterCap}>{t.pfRole}</span>
          <select value={filters.role} onChange={(e) => filter("role", e.target.value)}
            style={S.filterSelect} data-filter="role">
            <option value="">{t.pfAll}</option>
            {PEOPLE_ROLES.map((r) => <option key={r} value={r}>{t.pfRoles[r]}</option>)}
          </select>
        </label>
        <label style={S.filterField}>
          <span style={S.filterCap}>{t.pfTitle}</span>
          <select value={filters.title} onChange={(e) => filter("title", e.target.value)}
            style={S.filterSelect} data-filter="title">
            <option value="">{t.pfAll}</option>
            <option value="none">{t.pfNoTitle}</option>
            {titles.map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}
          </select>
        </label>
        <label style={S.filterField}>
          <span style={S.filterCap}>{t.pfState}</span>
          <select value={filters.state} onChange={(e) => filter("state", e.target.value)}
            style={S.filterSelect} data-filter="state">
            <option value="">{t.pfAll}</option>
            {Object.entries(t.pfStates).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
          </select>
        </label>
      </div>
      {!canManage && <p style={S.hint}>{t.psOnlyAdmin}</p>}
      {error && <div style={S.errline} role="alert">{error}</div>}
      {done && <p style={S.flash} role="status">{done}</p>}
      {list && found.length === 0 && <p style={S.hint}>{t.pfNone}</p>}
      <div style={S.list}>
        {found.map((p) => (
          <div key={p.person_id} style={S.changeRow} data-person={p.username ?? p.person_id}>
            <PersonLine t={t} p={p} />
            {p.suspension && (
              <div style={S.reviewDetail}>
                {p.suspension.ends_at
                  ? t.psUntil.replace("{date}", stamp(lang, p.suspension.ends_at, true))
                  : t.psForever} · <span data-user-content>{p.suspension.reason}</span>
              </div>
            )}
            {edited === p.person_id && <p style={S.flash} role="status">{t.pcDone}</p>}
            <div style={S.reviewActions}>
              {/* Only an account in use can be sent an e-mail. */}
              {canMail && p.status === "active" && p.person_id !== live.who.person_id && (
                <button onClick={() => onMail(p)} style={S.smallGhost}
                  data-action="mail-person">{t.pfMail}</button>
              )}
              {canManage && p.username && p.status !== "closed" && p.person_id !== live.who.person_id && (
                <button onClick={() => openPanel(p, "edit")} style={S.smallGhost}
                  data-action="edit-profile">{t.pcEdit}</button>
              )}
              {canSuspend && !p.admin && !p.suspension && p.status !== "closed" && (
                <button onClick={() => openPanel(p, "suspend")} style={S.smallGhost}
                  data-action="suspend">{t.psSuspend}</button>
              )}
              {canSuspend && p.suspension && (
                <button onClick={() => openPanel(p, "lift")} style={S.smallGhost}
                  data-action="lift">{t.psLift}</button>
              )}
              {canSuspend && !p.admin && !p.staff && (
                <button onClick={() => openPanel(p, "void")} style={S.smallGhost}
                  data-action="void">{t.voidAction}</button>
              )}
              <button onClick={() => openPanel(p, "history")} style={S.smallGhost}
                data-action="history">
                {open?.id === p.person_id && open.mode === "history" ? t.pfHideHistory : t.pfHistory}
              </button>
            </div>

            {open?.id === p.person_id && open.mode === "edit" && (
              <EditProfile t={t} p={p} options={options} offline={offline}
                onDone={afterEdit} onCancel={() => setOpen(null)} />
            )}
            {open?.id === p.person_id && open.mode === "suspend" && (
              <div style={S.confirm} data-form="suspend">
                <div style={S.confirmTitle}>{t.psSuspend}</div>
                <p style={S.confirmBody}>{t.psWhat}</p>
                <div style={S.fieldCap}>{t.psDuration}</div>
                <div style={S.chips} role="radiogroup" aria-label={t.psDuration}>
                  {[1, 7, 30, null].map((d) => (
                    <button key={String(d)} type="button" role="radio" aria-checked={days === d}
                      onClick={() => setDays(d)} data-days={String(d)}
                      style={{ ...S.chip, ...(days === d ? S.chipOn : null) }}>
                      {d ? t.psDays[d] : t.psOpenEnded}
                    </button>
                  ))}
                </div>
                <label style={S.fieldCap}>{t.psReason}</label>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2}
                  maxLength={500} style={S.textarea} data-field="suspend-reason" />
                <label style={S.fieldCap}>{t.psNote}</label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
                  maxLength={1000} style={S.textarea} data-field="suspend-note" />
                <p style={S.hint}>{t.psNoteHint}</p>
                <div style={S.reviewActions}>
                  <button onClick={() => act(p)} disabled={busy || reason.trim().length < 5}
                    style={{ ...S.smallPrimary, ...(busy || reason.trim().length < 5 ? S.disabled : null) }}
                    data-action="confirm-suspend">{t.psConfirm}</button>
                  <button onClick={() => setOpen(null)} style={S.smallGhost}>{t.cancel}</button>
                </div>
              </div>
            )}

            {open?.id === p.person_id && open.mode === "void" && (
              <div style={S.confirm} data-form="void">
                <div style={S.confirmTitle}>{t.voidAction}</div>
                <p style={S.confirmBody}>{t.voidWhat}</p>
                <div style={S.fieldCap}>{t.voidPickAttempt}</div>
                {attempts === null && <p style={S.hint}>{t.voidLoading}</p>}
                {attempts?.length === 0 && (
                  <p style={S.hint} data-note="no-attempts">{t.voidNoAttempts}</p>
                )}
                {attempts?.length > 0 && <p style={S.hint}>{t.voidPrivacy}</p>}
                {attempts?.length > 0 && (
                  <div style={S.attemptList} role="radiogroup" aria-label={t.voidPickAttempt}
                    data-field="void-case">
                    {attempts.map((a) => (
                      <label key={a.case_key} data-attempt={a.case_key}
                        style={{ ...S.attemptRow, ...(caseKey === a.case_key ? S.attemptRowOn : null) }}>
                        <input type="radio" name={`void-${p.person_id}`} value={a.case_key}
                          checked={caseKey === a.case_key} onChange={() => setCaseKey(a.case_key)}
                          style={S.attemptRadio} />
                        <span style={S.attemptText}>
                          <span style={S.attemptTitle} data-user-content>{a.title ?? a.case_key}</span>
                          <span style={S.attemptMeta}>{attemptFacts(t, lang, a)}</span>
                          {a.flagged && <span style={S.attemptFlag}>{t.attemptFlagged}</span>}
                        </span>
                      </label>
                    ))}
                  </div>
                )}
                <label style={S.fieldCap}>{t.voidReason}</label>
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2}
                  maxLength={500} style={S.textarea} data-field="void-reason" />
                <div style={S.reviewActions}>
                  <button onClick={() => act(p)}
                    disabled={busy || !caseKey || reason.trim().length < 5}
                    style={{ ...S.smallPrimary,
                             ...(busy || !caseKey || reason.trim().length < 5 ? S.disabled : null) }}
                    data-action="void-confirm">{t.voidConfirm}</button>
                  <button onClick={() => setOpen(null)} style={S.smallGhost}>{t.cancel}</button>
                </div>
              </div>
            )}

            {open?.id === p.person_id && open.mode === "lift" && (
              <div style={S.decideBox} data-form="lift">
                <label style={S.fieldCap}>{t.psLiftNote}</label>
                <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2}
                  maxLength={500} style={S.textarea} />
                <div style={S.reviewActions}>
                  <button onClick={() => act(p)} disabled={busy} style={S.smallPrimary}
                    data-action="confirm-lift">{t.psLift}</button>
                  <button onClick={() => setOpen(null)} style={S.smallGhost}>{t.cancel}</button>
                </div>
              </div>
            )}

            {open?.id === p.person_id && open.mode === "history" && history && (
              <div style={S.decideBox} data-panel="history">
                <div style={S.fieldCap}>{t.phSuspensions}</div>
                {history.suspensions.length === 0 && <p style={S.hint}>{t.phNone}</p>}
                {history.suspensions.map((h, i) => (
                  <div key={i} style={S.historyRow}>
                    <span>{stamp(lang, h.starts_at)} → {h.ends_at ? stamp(lang, h.ends_at) : t.psForever}</span>
                    <span>{h.reason}</span>
                    {h.note && <span style={S.mono}>{h.note}</span>}
                    <span style={S.mono}>
                      {t.phBy.replace("{who}", h.by ?? "—")}
                      {h.lifted_at && (h.lifted_by
                        ? ` · ${t.phLiftedBy.replace("{who}", h.lifted_by)}`
                        : ` · ${t.phRanOut}`)}
                    </span>
                  </div>
                ))}
                <div style={S.fieldCap}>{t.phVoids}</div>
                {(history.voids ?? []).length === 0 && <p style={S.hint}>{t.phNone}</p>}
                {(history.voids ?? []).map((v) => (
                  <div key={v.case_key} style={S.historyRow} data-void={v.case_key}>
                    <span data-user-content>{v.title ?? v.case_key}</span>
                    <span>{stamp(lang, v.at)} · {num(v.points, lang)} {t.pointsShort}</span>
                    <span data-user-content>{v.reason}</span>
                    <span style={S.mono}>{t.phVoidBy.replace("{who}", v.by ?? "—")}</span>
                    {canSuspend && (
                      <span>
                        <button onClick={() => restore(p, v)} disabled={busy}
                          style={S.smallGhost} data-action="restore">{t.restore}</button>
                      </span>
                    )}
                  </div>
                ))}
                <div style={S.fieldCap}>{t.phChanges}</div>
                {history.changes.length === 0 && <p style={S.hint}>{t.phNone}</p>}
                {history.changes.map((c) => (
                  <div key={c.id} style={S.historyRow} data-change-state={c.by_admin ? "edited" : c.state}>
                    <span>
                      {stamp(lang, c.submitted_at)} · {c.by_admin
                        ? t.phCorrected.replace("{who}", c.by ?? "—")
                        : t.changeStates[c.state] ?? c.state}
                    </span>
                    <span style={S.mono}>
                      {(c.fields ?? []).map((f) => t.pqFields[f === "unit_id" ? "unit" : f] ?? f).join(", ")}
                    </span>
                    {c.reason && <span data-user-content>{c.reason}</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      {list && found.length < list.total && (
        <button onClick={showMore} disabled={busy} style={S.linkBtn}
          data-action="more-people">{t.pfMore}</button>
      )}
    </section>
  );
}


/* Where a unit sits among the choices: its faculty, and itself when it is a
   department. */
function unitChoice(units, unitId) {
  for (const f of units) {
    if (f.id === unitId) return [String(f.id), ""];
    if ((f.children ?? []).some((d) => d.id === unitId)) return [String(f.id), String(unitId)];
  }
  return ["", ""];
}

/* A full administrator edits what a person declared about themselves. The
   same rules hold as on the person's own form, and the reason is shown to the
   person. */
function EditProfile({ t, p, options, offline, onDone, onCancel }) {
  const units = useMemo(() => {
    const byName = (a, b) => a.name.localeCompare(b.name, "tr");
    return (options?.units ?? []).map((u) => ({ ...u, children: [...(u.children ?? [])].sort(byName) }))
      .sort(byName);
  }, [options]);
  const [startFaculty, startDept] = unitChoice(units, p.unit_id);
  const [given, setGiven] = useState(p.given_name ?? "");
  const [family, setFamily] = useState(p.family_name ?? "");
  const [username, setUsername] = useState(p.username ?? "");
  const [role, setRole] = useState(p.role);
  const [title, setTitle] = useState(p.title ?? "");
  const [faculty, setFaculty] = useState(startFaculty);
  const [dept, setDept] = useState(startDept);
  // The person's unit stays as it is until a unit is chosen here: also when it
  // is no longer among the units on offer, or when the list comes in after the
  // form has opened.
  const [unitTouched, setUnitTouched] = useState(false);
  useEffect(() => {
    if (!unitTouched) { setFaculty(startFaculty); setDept(startDept); }
  }, [units]);
  const [bio, setBio] = useState(p.bio ?? "");
  // Assignments and second programmes, beside the main unit.
  const [extras, setExtras] = useState(() => p.extra_units ?? []);
  const [extraFaculty, setExtraFaculty] = useState("");
  const [extraDept, setExtraDept] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);       // { field, text }
  const bioMax = options?.bio_max ?? 160;
  const extraMax = options?.extra_max ?? 3;
  const titles = (options?.titles ?? []).filter((x) => x.active || x.code === p.title);

  const facultyRow = units.find((u) => String(u.id) === faculty) ?? null;
  const needsDept = Boolean(facultyRow && facultyRow.children.length && !facultyRow.selectable);
  const picked = facultyRow ? (dept ? Number(dept) : (needsDept ? null : facultyRow.id)) : null;
  const unitId = unitTouched ? picked : p.unit_id;
  const unlisted = !unitTouched && p.unit_id != null && units.length > 0 && !startFaculty;
  const unitName = [p.faculty, p.department].filter(Boolean).join(" / ");
  const chooseFaculty = (v) => { setUnitTouched(true); setFaculty(v); setDept(""); };
  const chooseDept = (v) => { setUnitTouched(true); setDept(v); };

  const extraRow = units.find((u) => String(u.id) === extraFaculty) ?? null;
  const extraNeedsDept = Boolean(extraRow && extraRow.children.length && !extraRow.selectable);
  const extraPicked = extraRow
    ? (extraDept ? Number(extraDept) : (extraNeedsDept ? null : extraRow.id)) : null;
  const extraFull = extras.length >= extraMax;
  const extraIsMain = extraPicked != null && extraPicked === unitId;
  const extraOk = extraPicked != null && !extraFull && !extraIsMain
    && !extras.some((x) => x.id === extraPicked);
  const addExtra = () => {
    if (!extraOk) return;
    const dept = extraRow.children.find((u) => u.id === extraPicked);
    setExtras((xs) => [...xs, { id: extraPicked, faculty: extraRow.name,
                                department: dept ? dept.name : null, closed: false }]);
    setExtraFaculty(""); setExtraDept("");
  };
  const removeExtra = (id) => setExtras((xs) => xs.filter((x) => x.id !== id));
  const extraIds = extras.map((x) => x.id).sort((a, b) => a - b);
  const extrasChanged = extraIds.join(",")
    !== (p.extra_units ?? []).map((x) => x.id).sort((a, b) => a - b).join(",");

  // What the button waits for, said in words beside it.
  const sameTitle = (role === "student" ? "" : title) === (p.role === "student" ? "" : (p.title ?? ""));
  const changed = given.trim() !== (p.given_name ?? "") || family.trim() !== (p.family_name ?? "")
    || username.trim().toLowerCase() !== (p.username ?? "").toLowerCase() || role !== p.role
    || !sameTitle || unitId !== p.unit_id || bio.trim() !== (p.bio ?? "") || extrasChanged;
  const missing = [
    !changed && "change", !given.trim() && "given", !family.trim() && "family",
    username.trim().length < 3 && "username", !unitId && (needsDept ? "dept" : "unit"),
    reason.trim().length < 5 && "reason",
  ].filter(Boolean).map((k) => t.pcNeed[k]);
  const ready = missing.length === 0;
  const missingText = missing.length ? (() => {
    const list = missing.join(", ");
    const first = t === L.en ? list : list.charAt(0).toLocaleUpperCase("tr") + list.slice(1);
    return t.pcMissing.replace("{list}", first);
  })() : null;

  // The administrative title and administrative staff go together, as on the
  // person's own form.
  const pickRole = (r) => {
    setRole(r);
    if (r === "student" || (r === "academic" && title === "idari")) setTitle("");
  };
  const pickTitle = (code) => {
    setTitle(code);
    if (code === "idari") setRole("admin_staff");
  };

  const save = async () => {
    setBusy(true); setError(null);
    const body = {
      given_name: given, family_name: family, username: username.trim().toLowerCase(),
      unit_id: unitId, role, title: role === "student" ? null : (title || null),
      bio: bio.trim() || null, reason: reason.trim(),
      ...(extrasChanged ? { extra_unit_ids: extraIds } : {}),
    };
    try {
      if (offline) {
        const label = titles.find((x) => x.code === body.title)?.label ?? null;
        const { extra_unit_ids: _ids, ...kept } = body;
        onDone({ ...p, ...kept, name: `${given} ${family}`, title_label: label,
                 extra_units: extras, approved: true, waiting: false });
        return;
      }
      const r = await admin.correctProfile(p.person_id, body);
      onDone(r.person, r.waiting_closed);
    } catch (e) {
      const d = e.detail;
      setError({ field: d?.field ?? null, text: (d?.reason && t.fieldErrors[d.reason]) || e.message });
    } finally { setBusy(false); }
  };

  const fieldError = (field) => error?.field === field && (
    <div style={S.errline} role="alert" data-error={field}>{error.text}</div>
  );

  return (
    <div style={S.decideBox} data-form="edit-profile">
      <div style={S.confirmTitle}>{t.pcEdit}</div>
      <p style={S.confirmBody}>{t.pcWhat}</p>
      {p.waiting && <p style={S.confirmBody} data-note="waiting">{t.pcWaiting}</p>}
      <div style={S.formGrid}>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.pqFields.given_name}</span>
          <input value={given} onChange={(e) => setGiven(e.target.value)} maxLength={60}
            style={S.formInput} data-field="edit-given" />
          {fieldError("given_name")}
        </label>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.pqFields.family_name}</span>
          <input value={family} onChange={(e) => setFamily(e.target.value)} maxLength={60}
            style={S.formInput} data-field="edit-family" />
          {fieldError("family_name")}
        </label>
      </div>
      <label style={S.formField}>
        <span style={S.fieldCap}>{t.pqFields.username}</span>
        <input value={username} onChange={(e) => setUsername(e.target.value)} maxLength={24}
          autoCapitalize="none" spellCheck={false} style={S.formInput} data-field="edit-username" />
        {fieldError("username")}
      </label>
      <div style={S.fieldCap}>{t.pcRole}</div>
      <div style={S.chips} role="radiogroup" aria-label={t.pcRole}>
        {PEOPLE_ROLES.map((r) => (
          <button key={r} type="button" role="radio" aria-checked={role === r}
            onClick={() => pickRole(r)} data-role={r}
            style={{ ...S.chip, ...(role === r ? S.chipOn : null) }}>{t.pfRoles[r]}</button>
        ))}
      </div>
      <label style={S.formField}>
        <span style={S.fieldCap}>{t.pcTitle}</span>
        <select value={role === "student" ? "" : title} disabled={role === "student"}
          onChange={(e) => pickTitle(e.target.value)} style={S.formInput} data-field="edit-title">
          <option value="">{t.pcNoTitle}</option>
          {titles.map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}
        </select>
        {role === "student" && <span style={S.hint}>{t.pcStudentTitle}</span>}
      </label>
      <div style={S.formGrid}>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.pcUnit}</span>
          <select value={faculty} onChange={(e) => chooseFaculty(e.target.value)}
            style={S.formInput} data-field="edit-faculty">
            <option value="">{t.pcPick}</option>
            {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
          </select>
        </label>
        {facultyRow && facultyRow.children.length > 0 && (
          <label style={S.formField}>
            <span style={S.fieldCap}>{t.pcDept}</span>
            <select value={dept} onChange={(e) => chooseDept(e.target.value)} style={S.formInput}
              data-field="edit-dept">
              <option value="">{needsDept ? t.pcPick : "—"}</option>
              {facultyRow.children.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
          </label>
        )}
      </div>
      {unlisted && (
        <p style={S.hint} data-note="unit-kept">{t.pcUnitKept.replace("{unit}", unitName || "—")}</p>
      )}
      <div style={S.formField} data-section="edit-extra" data-extra-count={extras.length}>
        <span style={S.fieldCap}>{t.pcExtra}</span>
        <span style={S.hint}>{t.pcExtraHelp.replace("{n}", extraMax)}</span>
        {extras.length === 0 && <span style={S.hint} data-note="extra-none">{t.pcExtraNone}</span>}
        {extras.map((x) => (
          <div key={x.id} style={S.extraLine} data-extra-unit={x.id}>
            <span style={{ flex: 1 }}>{extraName(t, x)}</span>
            <button type="button" onClick={() => removeExtra(x.id)} style={S.smallGhost}
              data-action="edit-extra-remove" aria-label={`${t.pcExtraRemove}: ${extraName(t, x)}`}>
              {t.pcExtraRemove}
            </button>
          </div>
        ))}
        {!extraFull && (
          <div style={S.formGrid}>
            <select value={extraFaculty} style={S.formInput} data-field="edit-extra-faculty"
              aria-label={`${t.pcExtra}: ${t.pcUnit}`}
              onChange={(e) => { setExtraFaculty(e.target.value); setExtraDept(""); }}>
              <option value="">{t.pcPick}</option>
              {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
            </select>
            {extraRow && extraRow.children.length > 0 && (
              <select value={extraDept} style={S.formInput} data-field="edit-extra-dept"
                aria-label={`${t.pcExtra}: ${t.pcDept}`}
                onChange={(e) => setExtraDept(e.target.value)}>
                <option value="">{extraNeedsDept ? t.pcPick : "—"}</option>
                {extraRow.children.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
              </select>
            )}
          </div>
        )}
        {!extraFull && (
          <div style={S.reviewActions}>
            <button type="button" onClick={addExtra} disabled={!extraOk} data-action="edit-extra-add"
              style={{ ...S.smallGhost, ...(!extraOk ? S.disabled : null) }}>{t.pcExtraAdd}</button>
            {extraIsMain && <span style={S.hint} data-note="extra-main">{t.pcExtraSame}</span>}
          </div>
        )}
        {extraFull && <span style={S.hint} data-note="extra-full">{t.pcExtraFull}</span>}
        {fieldError("extra_units")}
      </div>
      <label style={S.formField}>
        <span style={S.fieldCap}>{t.pcBio}</span>
        <textarea value={bio} rows={2} maxLength={bioMax} style={S.textarea} data-field="edit-bio"
          onChange={(e) => setBio(e.target.value.replace(/\s*\n\s*/g, " ").slice(0, bioMax))} />
        <span style={S.mono}>{bio.length}/{bioMax}</span>
        {fieldError("bio")}
      </label>
      <label style={S.formField}>
        <span style={S.fieldCap}>{t.pcReason}</span>
        <textarea value={reason} rows={2} maxLength={500} onChange={(e) => setReason(e.target.value)}
          style={S.textarea} data-field="edit-reason" />
      </label>
      {error && !error.field && <div style={S.errline} role="alert">{error.text}</div>}
      {missingText && <p style={S.hint} data-note="edit-missing">{missingText}</p>}
      <div style={S.reviewActions}>
        <button onClick={save} disabled={busy || !ready} data-action="save-profile"
          style={{ ...S.smallPrimary, ...(busy || !ready ? S.disabled : null) }}>{t.pcSave}</button>
        <button onClick={onCancel} style={S.smallGhost}>{t.cancel}</button>
      </div>
    </div>
  );
}

function SuspendedList({ t, lang, live, offline, version, onChange }) {
  const [list, setList] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const canSuspend = live.who.can_suspend;

  const load = React.useCallback(async () => {
    if (offline) { setList(SAMPLE_PEOPLE.people.filter((p) => p.suspension)); return; }
    try { setList(await admin.suspensions()); setError(null); }
    catch (e) { setError(e.message); }
  }, [offline, version]);
  useEffect(() => { load(); }, [load]);

  const lift = async (p) => {
    if (offline) { setList((x) => x.filter((y) => y.person_id !== p.person_id)); return; }
    setBusy(p.person_id);
    try { await admin.lift(p.person_id, null); onChange?.(); }
    catch (e) { setError(e.message); }
    finally { setBusy(null); }
  };

  return (
    <section style={S.card} data-card="suspended">
      <div style={S.cardHead}>
        {t.plHead}{list && <span style={S.mono}> · {list.length}</span>}
      </div>
      {error && <div style={S.errline} role="alert">{error}</div>}
      {list && list.length === 0 && <p style={S.hint}>{t.plNone}</p>}
      <div style={S.list}>
        {(list ?? []).map((p) => (
          <div key={p.person_id} style={S.changeRow} data-suspended={p.username ?? p.person_id}>
            <PersonLine t={t} p={p} />
            <div style={S.reviewDetail}>
              {p.suspension.ends_at
                ? t.psUntil.replace("{date}", stamp(lang, p.suspension.ends_at, true))
                : t.psForever} · <span data-user-content>{p.suspension.reason}</span>
            </div>
            {p.suspension.note && <div style={S.mono} data-user-content>{p.suspension.note}</div>}
            {canSuspend && (
              <div style={S.reviewActions}>
                <button onClick={() => lift(p)} disabled={busy === p.person_id}
                  style={S.smallGhost}>{t.psLift}</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* ---------------------------------- units --------------------------------- */


/* Who can get in at all.
 *
 * This is the platform's whole identity check: an address whose domain is not
 * listed here cannot register, and nobody outside finds out — they just fail to
 * sign up. So the screen shows how many people came in through each rule, and
 * says plainly what turning one off does and does not do. */

/* Without a server: the super administrator, an editor and a case author. */
const SAMPLE_STAFF = {
  can_edit: true, super_set: true,
  staff: [
    { person_id: 1, name: "Yönetici Kişi", username: "yonetici", panel_role: "yazem_admin",
      case_role: "reviewer", since: "2026-09-01T10:00:00+03:00", super: true, me: true,
      status: "active", email: "ornek.yonetici@sdu.edu.tr" },
    { person_id: 7, name: "Can Öztürk", username: "can.ozturk", panel_role: "yazem_editor",
      case_role: "reviewer", since: "2026-09-12T09:30:00+03:00", super: false, me: false,
      status: "active", email: "ornek.editor@sdu.edu.tr" },
    { person_id: 12, name: "Ece Yalçın", username: "ece.yalcin", panel_role: null,
      case_role: "contributor", since: "2026-10-02T14:00:00+03:00", super: false, me: false,
      status: "active", email: "ornek.yazar@sdu.edu.tr" },
  ],
};

/* The two roles a person can hold: one in the panel, one in case writing. */
function RoleSelects({ t, panel, caseRole, fixed, onPanel, onCase }) {
  return (
    <div style={S.ruleForm}>
      <label style={S.limitField}>
        <span style={S.ruleCap}>{t.staffPanel}</span>
        <select value={panel} onChange={(e) => onPanel(e.target.value)} disabled={fixed}
          style={S.input} data-field="staff-panel">
          {!fixed && <option value="">{t.staffNone}</option>}
          {["yazem_admin", "yazem_editor", "viewer"].map((k) => (
            <option key={k} value={k}>{t.panelRoles[k]}</option>
          ))}
        </select>
      </label>
      <label style={S.limitField}>
        <span style={S.ruleCap}>{t.staffCase}</span>
        <select value={caseRole} onChange={(e) => onCase(e.target.value)} style={S.input}
          data-field="staff-case">
          <option value="">{t.staffNone}</option>
          {["contributor", "reviewer"].map((k) => (
            <option key={k} value={k}>{t.caseRoles[k]}</option>
          ))}
        </select>
      </label>
    </div>
  );
}

/* Who works in the panel or writes cases. Every administrator sees the list,
   and the super administrator alone gives and takes the roles. */
function StaffCard({ t, lang, offline }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [panelRole, setPanelRole] = useState("yazem_editor");
  const [caseRole, setCaseRole] = useState("");
  const [editing, setEditing] = useState(null);       // { person_id, panel_role, case_role }
  const [confirming, setConfirming] = useState(null); // { kind, body, title, after }

  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_STAFF); return; }
    try { setData(await admin.staff()); } catch (e) { setFlash(e.message); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="staff">
        <div style={S.cardHead}>{t.staffHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }

  const rows = data.staff ?? [];
  const canEdit = Boolean(data.can_edit);
  const label = (r) => r?.name || (r?.username ? `@${r.username}` : r?.email || `#${r?.person_id}`);

  const save = async (body, after) => {
    if (offline) { setFlash(t.notSaved); setConfirming(null); return; }
    setBusy(true); setFlash(null);
    try {
      const r = await admin.setStaff(body);
      setData((d) => ({ ...d, staff: r.staff }));
      setFlash(r.left ? fillIn(plural(t, "staffLeft", r.runs), { n: r.runs })
        : r.joined ? t.staffJoined : r.changed ? t.staffChanged : t.staffSame);
      setEditing(null);
      after?.();
    } catch (e) { setFlash(e.message); }
    finally { setBusy(false); setConfirming(null); }
  };

  const add = () => {
    const address = email.trim().toLowerCase();
    const body = { email: address, panel_role: panelRole || null, case_role: caseRole || null };
    const after = () => setEmail("");
    // Someone already on the list only changes roles: nothing to warn about.
    if (rows.some((r) => (r.email ?? "").toLowerCase() === address)) save(body, after);
    else setConfirming({ kind: "add", body, title: address, after });
  };

  const change = () => {
    const body = { person_id: editing.person_id, panel_role: editing.panel_role || null,
                   case_role: editing.case_role || null };
    if (!body.panel_role && !body.case_role) {
      setConfirming({ kind: "remove", body,
                      title: label(rows.find((r) => r.person_id === editing.person_id)) });
    } else {
      save(body);
    }
  };

  const ready = email.includes("@") && (panelRole || caseRole) && !busy;
  return (
    <section style={S.card} data-panel="staff">
      <div style={S.cardHead}>{t.staffHead}</div>
      <p style={S.note}>{t.staffWhat}</p>

      {rows.length === 0 ? <p style={S.hint}>{t.staffEmpty}</p> : (
        <div style={S.list}>
          {rows.map((r) => (
            <div key={r.person_id} style={S.staffRow} data-staff={r.person_id}>
              <div style={S.staffTop}>
                <div style={S.staffWho}>
                  <span style={S.reviewName} data-user-content>{label(r)}</span>
                  {r.me && <span style={S.mono}> ({t.staffYou})</span>}
                  {r.email && r.email !== label(r) && (
                    <div style={S.email} data-user-content data-email>{r.email}</div>
                  )}
                </div>
                <div style={S.chips}>
                  {r.super && (
                    <span style={{ ...S.pill, color: ACCENT, borderColor: ACCENT }}
                      data-super>{t.staffSuper}</span>
                  )}
                  {r.panel_role && (
                    <span style={{ ...S.pill, color: TEXT, borderColor: LINE }}
                      data-panel-role={r.panel_role}>{t.panelRoles[r.panel_role] ?? r.panel_role}</span>
                  )}
                  {r.case_role && (
                    <span style={{ ...S.pill, color: TEXT, borderColor: LINE }}
                      data-case-role={r.case_role}>{t.caseRoles[r.case_role] ?? r.case_role}</span>
                  )}
                  <span style={S.mono}>{fillIn(t.staffSince, { date: day(r.since, lang) })}</span>
                </div>
              </div>
              {canEdit && editing?.person_id !== r.person_id && (
                <div style={S.reviewActions}>
                  <button onClick={() => {
                    setConfirming(null);
                    setEditing({ person_id: r.person_id, panel_role: r.panel_role ?? "",
                                 case_role: r.case_role ?? "" });
                  }} style={S.smallGhost} data-action="staff-edit">{t.staffChange}</button>
                  {!r.super && (
                    <button onClick={() => {
                      setEditing(null);
                      setConfirming({ kind: "remove", title: label(r),
                                      body: { person_id: r.person_id, panel_role: null,
                                              case_role: null } });
                    }} style={S.smallGhost} data-action="staff-remove">{t.staffRemove}</button>
                  )}
                </div>
              )}
              {canEdit && editing?.person_id === r.person_id && (
                <div style={S.staffForm} data-form="staff-edit">
                  <RoleSelects t={t} panel={editing.panel_role} caseRole={editing.case_role}
                    fixed={r.super}
                    onPanel={(v) => setEditing((x) => ({ ...x, panel_role: v }))}
                    onCase={(v) => setEditing((x) => ({ ...x, case_role: v }))} />
                  {r.super && <p style={S.hint}>{t.staffSuperFixed}</p>}
                  <div style={S.actions}>
                    <button onClick={change} disabled={busy} data-action="staff-save"
                      style={{ ...S.primary, ...(busy ? S.disabled : null) }}>{t.staffSave}</button>
                    <button onClick={() => setEditing(null)} style={S.ghost}>{t.cancel}</button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {confirming && (
        <div style={S.confirm} data-confirm={`staff-${confirming.kind}`}>
          <div style={S.confirmTitle} data-user-content>{confirming.title}</div>
          <p style={S.confirmBody}>
            {confirming.kind === "add" ? t.staffAddConfirm : t.staffRemoveConfirm}
          </p>
          <div style={S.actions}>
            <button onClick={() => setConfirming(null)} style={S.ghost}>{t.closeNo}</button>
            <button onClick={() => save(confirming.body, confirming.after)} disabled={busy}
              data-action="staff-yes"
              style={{ ...S.primary, ...(busy ? S.disabled : null) }}>{t.staffYes}</button>
          </div>
        </div>
      )}

      {canEdit ? (
        <>
          <div style={{ ...S.cardHead, marginTop: 18 }}>{t.staffAddHead}</div>
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder={t.staffEmail} aria-label={t.staffEmail} data-field="staff-email"
            autoComplete="off" style={{ ...S.input, fontFamily: MONO, width: "100%" }} />
          <RoleSelects t={t} panel={panelRole} caseRole={caseRole}
            onPanel={setPanelRole} onCase={setCaseRole} />
          <p style={S.hint}>{t.staffAddHint}</p>
          <div style={S.actions}>
            <button onClick={add} disabled={!ready} data-action="staff-add"
              style={{ ...S.primary, ...(ready ? null : S.disabled) }}>{t.staffAdd}</button>
          </div>
        </>
      ) : (
        <p style={S.hint} data-readonly="staff">
          {data.super_set ? t.staffSuperOnly : t.staffNoSuper}
        </p>
      )}
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

function Access({ t, live, offline, reload }) {
  const [domain, setDomain] = useState("");
  const [role, setRole] = useState("student");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [confirming, setConfirming] = useState(null);

  const rows = live.domains;
  const canManage = live.who.can_manage_access;

  const act = async (fn) => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true); setFlash(null);
    try { await fn(); reload(); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); setConfirming(null); }
  };

  return (
    <section style={S.card} data-panel="domains">
      <div style={S.cardHead}>{t.domains}</div>
      <p style={S.note}>{t.domainWhat}</p>

      <div style={S.list}>
        {rows.map((d) => (
          <div key={d.domain} data-domain={d.domain}
            style={{ ...S.domainRow, opacity: d.is_active ? 1 : 0.55 }}>
            <span style={S.domainName}>@{d.domain}</span>
            <span style={{ ...S.pill, color: ACCENT, borderColor: ACCENT }}>
              {t.roles[d.role] ?? d.role}
            </span>
            <span style={S.mono}>{d.people ?? 0} {t.registered}</span>
            <span style={{ ...S.mono, color: d.is_active ? GOOD : MUTED }}>
              {d.is_active ? t.open : t.closed_}
            </span>
            {canManage && (
              <button style={S.smallGhost} disabled={busy} data-action="domain-toggle"
                onClick={() => (d.is_active ? setConfirming(d)
                  : act(() => admin.setDomainState(d.domain, true)))}>
                {d.is_active ? t.closeDomain : t.openDomain}
              </button>
            )}
            {canManage && (d.people ?? 0) === 0 && (
              <button style={S.smallGhost} disabled={busy}
                onClick={() => act(() => admin.removeDomain(d.domain))}>
                {t.deleteDomain}
              </button>
            )}
          </div>
        ))}
      </div>
      {confirming && (
        <div style={S.confirm} data-confirm="close-domain">
          <div style={S.confirmTitle}>@{confirming.domain}</div>
          <p style={S.confirmBody}>{plural(t, "closeConfirm", confirming.people ?? 0).replace("{n}", confirming.people ?? 0)}</p>
          <div style={S.actions}>
            <button onClick={() => setConfirming(null)} style={S.ghost}>{t.closeNo}</button>
            <button onClick={() => act(() => admin.setDomainState(confirming.domain, false))}
              disabled={busy} data-action="domain-close-yes"
              style={{ ...S.primary, ...(busy ? S.disabled : null) }}>{t.closeYes}</button>
          </div>
        </div>
      )}

      <p style={S.note}>{t.closeMeans}</p>

      {!canManage ? (
        <p style={S.hint} data-readonly="domains">{t.domainsReadOnly}</p>
      ) : (
        <>
          <div style={S.cardHead}>{t.domainNewHead}</div>
          <div style={S.domainForm}>
            <span style={S.at}>@</span>
            <input value={domain} onChange={(e) => setDomain(e.target.value)}
              placeholder={t.domainExample} style={{ ...S.input, fontFamily: MONO }} />
            <select value={role} onChange={(e) => setRole(e.target.value)} style={S.input}>
              <option value="student">{t.roles.student}</option>
              <option value="academic">{t.roles.academic}</option>
              <option value="admin_staff">{t.roles.admin_staff}</option>
            </select>
          </div>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200}
            placeholder={t.domainNote} style={{ ...S.input, marginTop: 8, width: "100%" }} />
          <p style={S.hint}>{t.roleWarning}</p>

          <div style={S.actions}>
            <button disabled={busy || !domain.trim()}
              style={{ ...S.primary, ...(busy || !domain.trim() ? S.disabled : null) }}
              onClick={() => act(async () => {
                await admin.addDomain(domain.trim(), role, note.trim() || null);
                setDomain(""); setNote("");
              })}>
              {t.addDomain}
            </button>
          </div>
        </>
      )}
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

/* A short code from a unit's Turkish name: the first letters of its words,
   under the parent's code for a sub-unit. The person adding it can change it. */
const FOLD = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a", î: "i", û: "u" };
const SMALL_WORDS = new Set(["ve", "ile", "of", "and"]);
function codeFor(name, parentCode, depth) {
  const words = name.toLocaleLowerCase("tr").split(/[^a-zçğıiöşüâîû0-9]+/).filter(Boolean)
    .filter((w) => !SMALL_WORDS.has(w));
  const fold = (w) => [...w].map((c) => FOLD[c] ?? c).join("");
  let stem = words.map((w) => fold(w)[0]).join("");
  if (stem.length < 2) stem = fold(words[0] ?? "").slice(0, 6);
  stem = stem.replace(/[^a-z0-9]/g, "").slice(0, 12);
  if (!stem) return "";
  const head = depth >= 1 && parentCode ? `${parentCode.toLowerCase()}-` : "";
  return (/^[a-z]/.test(head + stem) ? head + stem : `u${head}${stem}`).slice(0, 30);
}

/* The code itself when no unit has it, otherwise the first free one with a
   number after it. */
function freeCode(code, taken) {
  if (!code || !taken.has(code)) return code;
  for (let i = 2; i < 1000; i += 1) {
    const next = `${code.slice(0, 30 - String(i).length)}${i}`;
    if (!taken.has(next)) return next;
  }
  return code;
}

const UNIT_CODE_RE = /^[a-z][a-z0-9_-]{1,29}$/;

/* The kind a name says it is, until the person picks one. */
function kindFor(name, depth) {
  const n = name.toLocaleLowerCase("tr");
  if (/meslek yüksekokulu/.test(n)) return "vocational_school";
  if (/yüksekokulu|konservatuvar/.test(n)) return "school";
  if (/fakültesi/.test(n)) return "faculty";
  if (/enstitüsü/.test(n)) return "institute";
  if (/merkezi/.test(n)) return "center";
  if (/bölümü/.test(n)) return "department";
  if (/başkanlığı|müdürlüğü|koordinatörlüğü|sekreterliği|müşavirliği/.test(n)) return "directorate";
  return depth >= 1 ? "department" : "faculty";
}

/* A list of units as it is pasted: one unit a line, the Turkish name first
   and the English one after a tab or a |. A number or a dash at the start of
   a line, as in a list copied from a page, is left out. */
function unitLines(text) {
  return text.split(/\r?\n/)
    .map((line) => line.replace(/^\s*(?:\d{1,3}[.)]\s+|[-•*–]\s+)/, "").trim())
    .filter(Boolean)
    .map((line) => {
      const [tr, en] = line.split(/\t|\s*\|\s*/);
      const tidy = (x) => (x ?? "").replace(/\s+/g, " ").trim();
      return { name_tr: tidy(tr), name_en: tidy(en) || null };
    });
}

/* Where the map counts a unit, as the panel lists it. */
function placeText(p) {
  if (!p) return null;
  return p.kind === "district" ? p.district : `${p.map_no}. ${p.name}`;
}

/* The place a unit has, as a value of the place menu. */
function placeValue(u) {
  const p = u.place;
  if (!p) return "none";
  if (u.depth === 2 && p.same_as_parent) return "parent";
  return p.kind === "district" ? `d:${p.district}` : `b:${p.location_id}`;
}

const SAMPLE_PLACES = {
  buildings: [
    { id: 5, map_no: 5, name: "Mühendislik Fakültesi E1 Blok", campus: "bati" },
    { id: 38, map_no: 38, name: "Yabancı Diller Yüksekokulu", campus: "dogu" },
  ],
  districts: ["Eğirdir", "Keçiborlu", "Yalvaç"],
};

/* The buildings on the map and its districts, read once a form needs them. */
function useUnitPlaces(offline, needed) {
  const [places, setPlaces] = useState(null);
  useEffect(() => {
    if (!needed) return;
    if (offline) { setPlaces(SAMPLE_PLACES); return; }
    admin.unitPlaces().then(setPlaces).catch(() => setPlaces({ buildings: [], districts: [] }));
  }, [needed, offline]);
  return places;
}

function PlaceSelect({ t, places, value, onChange, field, none = "", parentLabel = null }) {
  const group = (campus) => (places?.buildings ?? []).filter((b) => b.campus === campus);
  return (
    <select data-field={field} value={value} onChange={(e) => onChange(e.target.value)}
      style={S.filterSelect}>
      {parentLabel && <option value="parent">{parentLabel}</option>}
      <option value={none}>{t.unitPlaceNone}</option>
      {[["bati", t.unitPlaceWest], ["dogu", t.unitPlaceEast]].map(([campus, label]) => (
        group(campus).length > 0 && (
          <optgroup key={campus} label={label}>
            {group(campus).map((b) => (
              <option key={b.id} value={`b:${b.id}`}>{b.map_no}. {b.name}</option>
            ))}
          </optgroup>
        )
      ))}
      {(places?.districts ?? []).length > 0 && (
        <optgroup label={t.unitPlaceDistricts}>
          {places.districts.map((d) => <option key={d} value={`d:${d}`}>{d}</option>)}
        </optgroup>
      )}
    </select>
  );
}

function KindSelect({ t, value, onChange, field, label }) {
  return (
    <select data-field={field} value={value} onChange={(e) => onChange(e.target.value)}
      aria-label={label} style={S.filterSelect}>
      {Object.entries(t.unitKinds).map(([k, text]) => (
        <option key={k} value={k}>{text}</option>
      ))}
    </select>
  );
}

/* A new unit under another, one at a time or as a list. */
function UnitForm({ t, parent, offline, taken, onDone, onCancel }) {
  const [mode, setMode] = useState("single");
  const top = parent.depth === 0;
  const places = useUnitPlaces(offline, top);
  const firstChild = parent.depth === 1 && parent.selectable;
  const warn = firstChild && (
    <p style={{ ...S.hint, color: WARN_TEXT }} data-warn="first-child">
      {(mode === "list" ? t.unitFirstChildList : t.unitFirstChild)
        .replaceAll("{parent}", parent.name).replace("{n}", parent.people ?? 0)}
    </p>
  );
  const shared = { t, parent, offline, taken, places, top, warn, onDone, onCancel };
  return (
    <div style={S.reachBox} data-panel="unit-form" data-parent={parent.code} data-mode={mode}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                    gap: 10, flexWrap: "wrap" }}>
        <div style={S.cardHead}>{t.unitNewHead.replace("{parent}", parent.name)}</div>
        <div style={S.seg} role="group" aria-label={t.unitModeCap}>
          {[["single", t.unitModeSingle], ["list", t.unitModeList]].map(([m, label]) => (
            <button key={m} type="button" data-mode-pick={m} aria-pressed={mode === m}
              onClick={() => setMode(m)}
              style={{ ...S.segBtn, ...(mode === m ? S.segOn : null) }}>{label}</button>
          ))}
        </div>
      </div>
      {mode === "single" ? <OneUnit {...shared} /> : <UnitList {...shared} />}
    </div>
  );
}

function OneUnit({ t, parent, offline, taken, places, top, warn, onDone, onCancel }) {
  const [nameTr, setNameTr] = useState("");
  const [nameEn, setNameEn] = useState("");
  const [kind, setKind] = useState(null);
  const [code, setCode] = useState(null);
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const shownKind = kind ?? kindFor(nameTr, parent.depth);
  const shownCode = code ?? freeCode(codeFor(nameTr, parent.code, parent.depth), taken);
  const ready = nameTr.trim().length >= 3 && shownCode.length >= 2 && !busy;

  const save = async () => {
    if (!ready) return;
    setError(null);
    const name = nameTr.trim();
    if (offline) { onDone(t.unitAdded.replace("{name}", name)); return; }
    setBusy(true);
    try {
      const [what, value] = place ? place.split(":") : [null, null];
      await admin.addUnit({
        code: shownCode, name_tr: name, name_en: nameEn.trim() || null,
        kind: shownKind, parent_id: parent.id,
        location_id: what === "b" ? Number(value) : null,
        district: what === "d" ? value : null,
      });
      onDone(t.unitAdded.replace("{name}", name));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div style={S.formGrid}>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.unitNameTr}</span>
          <input data-field="unit-name-tr" value={nameTr} maxLength={200}
            placeholder={t.unitNameTrHint} onChange={(e) => setNameTr(e.target.value)}
            style={S.formInput} />
        </label>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.unitNameEn}</span>
          <input data-field="unit-name-en" value={nameEn} maxLength={200}
            onChange={(e) => setNameEn(e.target.value)} style={S.formInput} />
        </label>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.unitKind}</span>
          <KindSelect t={t} field="unit-kind" value={shownKind} onChange={setKind} />
        </label>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.unitCodeCap}</span>
          <input data-field="unit-code" value={shownCode} maxLength={30}
            onChange={(e) => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ""))}
            style={{ ...S.formInput, fontFamily: MONO }} />
        </label>
      </div>
      <p style={S.hint}>{t.unitCodeHint}</p>
      {top ? (
        <label style={{ ...S.formField, marginTop: 6 }}>
          <span style={S.fieldCap}>{t.unitPlace}</span>
          <PlaceSelect t={t} places={places} value={place} onChange={setPlace} field="unit-place" />
          <span style={S.hint}>{t.unitPlaceHint}</span>
        </label>
      ) : (
        <p style={S.hint}>{t.unitPlaceInherit.replace("{parent}", parent.name)}</p>
      )}
      {warn}
      {error && <div style={{ ...S.errline, margin: "10px 0 0" }} role="alert">{error}</div>}
      <div style={S.actions}>
        <button onClick={onCancel} style={S.ghost} data-action="unit-cancel">{t.unitCancel}</button>
        <button onClick={save} disabled={!ready} data-action="unit-save"
          style={{ ...S.primary, ...(!ready ? S.disabled : null) }}>{t.unitSave}</button>
      </div>
    </>
  );
}

function UnitList({ t, parent, offline, taken, places, top, warn, onDone, onCancel }) {
  const [text, setText] = useState("");
  // Kinds and codes changed by hand, by the Turkish name of the line.
  const [own, setOwn] = useState({});
  const [place, setPlace] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [problems, setProblems] = useState({});   // line number -> messages from the server

  const rows = useMemo(() => {
    const used = new Set(taken);
    const names = new Set();
    const list = unitLines(text).map((line) => {
      const mine = own[line.name_tr] ?? {};
      const kind = mine.kind ?? kindFor(line.name_tr, parent.depth);
      const code = mine.code ?? freeCode(codeFor(line.name_tr, parent.code, parent.depth), used);
      used.add(code);
      const key = line.name_tr.toLocaleLowerCase("tr");
      const local = line.name_tr.length < 3 ? t.unitListShort
        : names.has(key) ? t.unitListTwice : null;
      names.add(key);
      return { ...line, kind, code, local };
    });
    const counts = {};
    for (const r of list) counts[r.code] = (counts[r.code] ?? 0) + 1;
    return list.map((r) => ({
      ...r,
      codeProblem: !UNIT_CODE_RE.test(r.code) ? t.unitListCodeBad
        : counts[r.code] > 1 ? t.unitListCodeTwice : null,
    }));
  }, [text, own, taken, parent, t]);

  const tooMany = rows.length > 100;
  const ready = rows.length > 0 && !tooMany && !busy
    && rows.every((r) => !r.local && !r.codeProblem);
  const setFor = (name, patch) => {
    setOwn((o) => ({ ...o, [name]: { ...o[name], ...patch } }));
    setProblems({});
  };

  const save = async () => {
    if (!ready) return;
    setError(null); setProblems({});
    const done = plural(t, "unitListAdded", rows.length).replace("{n}", rows.length);
    if (offline) { onDone(done); return; }
    setBusy(true);
    try {
      await admin.addUnits({
        parent_id: parent.id,
        place: top ? (place || "none") : "default",
        items: rows.map((r) => ({ name_tr: r.name_tr, name_en: r.name_en,
                                  kind: r.kind, code: r.code })),
      });
      onDone(done);
    } catch (err) {
      const byLine = {};
      for (const p of err.detail?.problems ?? []) (byLine[p.line] ??= []).push(p.message);
      setProblems(byLine);
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <label style={S.formField}>
        <span style={S.fieldCap}>{t.unitListCap}</span>
        <textarea data-field="unit-list" value={text} rows={6} spellCheck={false}
          placeholder={t.unitListPlaceholder}
          onChange={(e) => { setText(e.target.value); setProblems({}); setError(null); }}
          style={{ ...S.textarea, minHeight: 130 }} />
      </label>
      <p style={S.hint}>{t.unitListHint}</p>
      {top ? (
        <label style={{ ...S.formField, marginTop: 6 }}>
          <span style={S.fieldCap}>{t.unitListPlaceAll}</span>
          <PlaceSelect t={t} places={places} value={place} onChange={setPlace} field="unit-list-place" />
          <span style={S.hint}>{t.unitPlaceHint}</span>
        </label>
      ) : (
        <p style={S.hint}>{t.unitPlaceInheritList.replace("{parent}", parent.name)}</p>
      )}
      {rows.length > 0 && (
        <div data-panel="unit-list-preview" style={{ marginTop: 10 }}>
          <div style={S.fieldCap}>{t.unitListPreview.replace("{n}", rows.length)}</div>
          <div style={{ overflowX: "auto" }}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={S.th}>#</th>
                  <th style={{ ...S.th, textAlign: "left" }}>{t.unitListCols.tr}</th>
                  <th style={{ ...S.th, textAlign: "left" }}>{t.unitListCols.en}</th>
                  <th style={{ ...S.th, textAlign: "left" }}>{t.unitListCols.kind}</th>
                  <th style={{ ...S.th, textAlign: "left" }}>{t.unitListCols.code}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const said = [r.local, r.codeProblem, ...(problems[i + 1] ?? [])].filter(Boolean);
                  const edge = said.length ? { borderBottom: "none" } : null;
                  return (
                    <React.Fragment key={i}>
                      <tr data-unit-line={i + 1} data-problem={said.length ? "yes" : undefined}>
                        <td style={{ ...S.td, ...edge, fontFamily: MONO, color: MUTED }}>{i + 1}</td>
                        <td style={{ ...S.td, ...edge, minWidth: 180 }}>{r.name_tr}</td>
                        <td style={{ ...S.td, ...edge, minWidth: 160, color: r.name_en ? TEXT : MUTED }}>
                          {r.name_en ?? "—"}</td>
                        <td style={{ ...S.td, ...edge }}>
                          <KindSelect t={t} field="unit-line-kind" value={r.kind}
                            label={`${t.unitListCols.kind} ${i + 1}`}
                            onChange={(k) => setFor(r.name_tr, { kind: k })} />
                        </td>
                        <td style={{ ...S.td, ...edge }}>
                          <input data-field="unit-line-code" value={r.code} maxLength={30}
                            aria-label={`${t.unitListCols.code} ${i + 1}`}
                            onChange={(e) => setFor(r.name_tr, {
                              code: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "") })}
                            style={{ ...S.formInput, fontFamily: MONO, minWidth: 140 }} />
                        </td>
                      </tr>
                      {said.length > 0 && (
                        <tr>
                          <td colSpan={5} style={{ ...S.td, color: ACCENT, fontSize: 12.5, paddingTop: 0 }}
                            role="alert" data-line-problem={i + 1}>{said.join(" ")}</td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={S.hint}>{t.unitListAllOrNone}</p>
        </div>
      )}
      {tooMany && <div style={{ ...S.errline, margin: "10px 0 0" }} role="alert">{t.unitListTooMany}</div>}
      {warn}
      {error && <div style={{ ...S.errline, margin: "10px 0 0" }} role="alert">{error}</div>}
      <div style={S.actions}>
        <button onClick={onCancel} style={S.ghost} data-action="unit-cancel">{t.unitCancel}</button>
        <button onClick={save} disabled={!ready} data-action="unit-list-save"
          style={{ ...S.primary, ...(!ready ? S.disabled : null) }}>
          {t.unitListSave.replace("{n}", rows.length)}</button>
      </div>
    </>
  );
}

/* A unit's names, kind and place on the map. The short code stays. */
function UnitEditForm({ t, unit, above, offline, onDone, onCancel }) {
  const places = useUnitPlaces(offline, true);
  const start = placeValue(unit);
  const firstTr = unit.name_tr ?? unit.name;
  const [nameTr, setNameTr] = useState(firstTr);
  const [nameEn, setNameEn] = useState(unit.name_en ?? "");
  const [kind, setKind] = useState(unit.kind ?? kindFor(firstTr, unit.depth));
  const [place, setPlace] = useState(start);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const changed = nameTr.trim() !== firstTr || (nameEn.trim() || null) !== (unit.name_en ?? null)
    || (unit.depth > 0 && kind !== (unit.kind ?? kind)) || place !== start;
  const ready = nameTr.trim().length >= 3 && changed && !busy;
  const parentLabel = unit.depth === 2
    ? t.unitPlaceParent.replace("{place}", placeText(above?.place) ?? t.unitAtNone.toLocaleLowerCase(t === L.en ? "en" : "tr"))
    : null;

  const save = async () => {
    if (!ready) return;
    setError(null);
    const name = nameTr.trim();
    if (offline) { onDone(t.unitEdited.replace("{name}", name)); return; }
    setBusy(true);
    try {
      const out = await admin.editUnit(unit.id, {
        name_tr: name, name_en: nameEn.trim() || null,
        kind: unit.depth === 0 ? null : kind,
        place: place === start ? "keep" : place,
      });
      const moved = out?.followed?.length ?? 0;
      onDone([t.unitEdited.replace("{name}", name),
              moved ? plural(t, "unitFollowed", moved).replace("{n}", moved) : null]
        .filter(Boolean).join(" "));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={S.reachBox} data-panel="unit-edit" data-unit-edit={unit.code}>
      <div style={S.cardHead}>{t.unitEditHead.replace("{name}", unit.name)}</div>
      <div style={S.formGrid}>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.unitNameTr}</span>
          <input data-field="unit-edit-name-tr" value={nameTr} maxLength={200}
            onChange={(e) => setNameTr(e.target.value)} style={S.formInput} />
        </label>
        <label style={S.formField}>
          <span style={S.fieldCap}>{t.unitNameEn}</span>
          <input data-field="unit-edit-name-en" value={nameEn} maxLength={200}
            onChange={(e) => setNameEn(e.target.value)} style={S.formInput} />
        </label>
        {unit.depth > 0 && (
          <label style={S.formField}>
            <span style={S.fieldCap}>{t.unitKind}</span>
            <KindSelect t={t} field="unit-edit-kind" value={kind} onChange={setKind} />
          </label>
        )}
      </div>
      <p style={S.hint} data-code-fixed>{t.unitCodeFixed.replace("{code}", unit.code)}</p>
      <label style={{ ...S.formField, marginTop: 6 }}>
        <span style={S.fieldCap}>{t.unitPlace}</span>
        <PlaceSelect t={t} places={places} value={place} onChange={setPlace}
          field="unit-edit-place" none="none" parentLabel={parentLabel} />
        <span style={S.hint}>{unit.depth === 1 ? t.unitPlaceMoves : t.unitPlaceHint}</span>
      </label>
      {error && <div style={{ ...S.errline, margin: "10px 0 0" }} role="alert">{error}</div>}
      <div style={S.actions}>
        <button onClick={onCancel} style={S.ghost} data-action="unit-edit-cancel">{t.unitCancel}</button>
        <button onClick={save} disabled={!ready} data-action="unit-edit-save"
          style={{ ...S.primary, ...(!ready ? S.disabled : null) }}>{t.unitEditSave}</button>
      </div>
    </div>
  );
}

/* A unit's name or code as a search compares it: case, dots and cedillas set
   aside, so "muhendislik" finds "Mühendislik". */
const foldName = (s) => (s ?? "").toLocaleLowerCase("tr-TR").replace(/ı/g, "i")
  .normalize("NFD").replace(/[\u0300-\u036f]/g, "");

/* The unit tree. The university's units are always listed; the sub-units of
   each open beneath it, grouped, when its count is pressed. A search shows
   the units it finds with the units above them, and a unit it finds with all
   of its sub-units. A new sub-unit's form opens below those already there. */
function Units({ t, lang, live, offline, reload, canWrite }) {
  const [closing, setClosing] = useState(null);
  const [adding, setAdding] = useState(null);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState(null);
  const [opened, setOpened] = useState(() => new Set());
  const [query, setQuery] = useState("");
  const taken = useMemo(() => new Set(live.units.map((u) => u.code)), [live.units]);
  const byId = useMemo(() => new Map(live.units.map((u) => [u.id, u])), [live.units]);
  const above = (u) => byId.get(u.parent_id ?? u.parent);
  const kids = useMemo(() => {
    const out = new Map();
    for (const u of live.units) {
      const up = byId.get(u.parent_id ?? u.parent);
      if (!up) continue;
      if (!out.has(up.id)) out.set(up.id, []);
      out.get(up.id).push(u);
    }
    for (const list of out.values()) {
      list.sort((a, b) => a.name.localeCompare(b.name, lang === "en" ? "en" : "tr"));
    }
    return out;
  }, [live.units, byId, lang]);
  const roots = useMemo(() => live.units.filter((u) => !byId.get(u.parent_id ?? u.parent)),
                        [live.units, byId]);
  const groups = useMemo(() => live.units.filter((u) => u.depth > 0 && kids.has(u.id)),
                         [live.units, kids]);
  const found = useMemo(() => {
    const q = foldName(query.trim());
    if (!q) return null;
    const shown = new Set();
    const down = (u) => { shown.add(u.id); (kids.get(u.id) ?? []).forEach(down); };
    for (const u of live.units) {
      if (![u.name, u.name_tr, u.name_en, u.code].some((x) => foldName(x).includes(q))) continue;
      down(u);
      for (let x = above(u); x; x = above(x)) shown.add(x.id);
    }
    return shown;
  }, [query, live.units, kids, byId]);

  const doClose = async () => {
    if (offline) { setClosing(null); return; }
    setBusy(true);
    try { await admin.closeUnit(closing.id); reload(); }
    finally { setBusy(false); setClosing(null); }
  };
  const done = (message) => {
    setAdding(null); setEditing(null);
    setFlash(message);
    if (!offline) reload();
  };
  const act = (what, u) => {
    setFlash(null);
    setAdding(what === "add" ? u : null);
    setEditing(what === "edit" ? u : null);
    setClosing(what === "close" ? u : null);
    // A sub-unit is added below those already there, which are shown.
    if (what === "add" && u.depth > 0) setOpened((was) => new Set(was).add(u.id));
  };
  const toggle = (u) => setOpened((was) => {
    const next = new Set(was);
    if (next.has(u.id)) next.delete(u.id); else next.add(u.id);
    return next;
  });
  const isOpen = (u) => u.depth === 0 || found != null || opened.has(u.id) || adding?.id === u.id;
  const where = (u) => {
    if (u.depth === 0 || u.place === undefined) return null;
    if (!u.place) return t.unitAtNone;
    if (u.depth === 2 && u.place.same_as_parent) return t.unitAtParent;
    return t.unitAt.replace("{place}", placeText(u.place));
  };

  const row = (u) => {
    const count = kids.get(u.id)?.length ?? 0;
    const label = plural(t, "unitKids", count).replace("{n}", count);
    const open = isOpen(u);
    return (
      <div style={{ ...S.unitRow, paddingLeft: u.depth === 0 ? 10 : u.depth === 1 ? 32 : 14 }}
        data-unit={u.code}>
        <span style={{ ...S.unitName, fontWeight: u.depth === 0 ? 700 : 600 }}>
          {u.name}
          {where(u) && (
            <span style={S.unitPlace} data-place={u.place
              ? (u.place.kind === "district" ? `d:${u.place.district}` : `b:${u.place.map_no}`)
              : "none"}>{where(u)}</span>
          )}
        </span>
        {u.depth > 0 && count > 0 && (found
          ? <span style={S.unitKidsShown} data-unit-kids={count}>{label}</span>
          : (
            <button type="button" style={{ ...S.unitKids, ...(open ? S.unitKidsOpen : null) }}
              data-action="unit-toggle" data-unit-kids={count} aria-expanded={open}
              onClick={() => toggle(u)}>
              <span aria-hidden="true">{open ? "▾" : "▸"}</span> {label}
            </button>
          ))}
        {u.depth === 1 && count === 0 && (
          <span style={S.unitKidsNone} data-unit-kids="0">{t.unitKidsNone}</span>
        )}
        <span style={S.unitCode}>{u.code}</span>
        <span style={S.mono}>{u.people ?? 0} {t.people}</span>
        {u.extra_people > 0 && (
          <span style={{ ...S.mono, color: MUTED }} data-extra-people={u.extra_people}
            title={plural(t, "unitExtraPeopleHelp", u.extra_people).replace("{n}", u.extra_people)}>
            {t.unitExtraPeople.replace("{n}", u.extra_people)}</span>
        )}
        {canWrite && (
          <button style={S.smallGhost} data-action="unit-edit" onClick={() => act("edit", u)}>
            {t.unitEdit}
          </button>
        )}
        {canWrite && u.depth < 2 && (
          <button style={S.smallGhost} data-action="unit-add" onClick={() => act("add", u)}>
            {t.addUnit}
          </button>
        )}
        {canWrite && u.depth > 0 && (
          <button onClick={() => act("close", u)} style={S.smallGhost} data-action="unit-close">
            {t.closeUnit}
          </button>
        )}
      </div>
    );
  };

  const branch = (u) => {
    if (found && !found.has(u.id)) return null;
    const children = (kids.get(u.id) ?? []).filter((k) => !found || found.has(k.id));
    const form = adding?.id === u.id && (
      <UnitForm t={t} parent={u} offline={offline} taken={taken}
        onDone={done} onCancel={() => setAdding(null)} />
    );
    return (
      <React.Fragment key={u.id}>
        {row(u)}
        {editing?.id === u.id && (
          <UnitEditForm t={t} unit={u} above={above(u)}
            offline={offline} onDone={done} onCancel={() => setEditing(null)} />
        )}
        {closing?.id === u.id && (
          <div style={S.confirm} data-panel="unit-close">
            <div style={S.confirmTitle}>{closing.name}</div>
            <p style={S.confirmBody}>
              {plural(t, "closeWarn", closing.people ?? 0).replace("{n}", closing.people ?? 0)}
            </p>
            <div style={S.actions}>
              <button onClick={() => setClosing(null)} style={S.ghost}>✕</button>
              <button onClick={doClose} disabled={busy} data-action="unit-close-yes"
                style={{ ...S.primary, ...(busy ? S.disabled : null) }}>{t.closeUnit}</button>
            </div>
          </div>
        )}
        {u.depth === 0 ? (
          <>{form}{children.map(branch)}</>
        ) : isOpen(u) && (children.length > 0 || form) && (
          <div style={S.unitGroup} data-unit-group={u.code}>
            {children.map(branch)}
            {form}
          </div>
        )}
      </React.Fragment>
    );
  };

  return (
    <section style={S.card}>
      <div style={S.cardHead}>{t.tree}</div>
      <p style={S.note}>{t.depthNote}</p>
      {!canWrite && <p style={S.hint} data-readonly="units">{t.unitWho}</p>}
      <div style={S.unitTools}>
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)}
          placeholder={t.unitSearchHint} aria-label={t.unitSearch} data-field="unit-search"
          style={S.input} />
        {!found && groups.length > 0 && (
          <>
            <button type="button" style={S.smallGhost} data-action="units-open-all"
              onClick={() => setOpened(new Set(groups.map((u) => u.id)))}>{t.unitOpenAll}</button>
            <button type="button" style={S.smallGhost} data-action="units-close-all"
              onClick={() => setOpened(new Set())}>{t.unitCloseAll}</button>
          </>
        )}
      </div>
      <p style={S.hint}>{t.unitTreeHow}</p>
      {flash && <p style={S.flash} role="status">{flash}</p>}
      {found && found.size === 0 && <p style={S.hint} data-note="unit-no-match">{t.unitNoMatch}</p>}
      <div style={S.list}>{roots.map(branch)}</div>
    </section>
  );
}

/* --------------------------------- reports -------------------------------- */

function Reports({ t, lang, live, offline }) {
  const rows = live.participation
    .map((r) => ({
      unit: r.unit ?? r.name_tr,
      eligible: r.eligible, finished: r.finished,
      pct: Number(r.pct ?? (r.eligible ? (r.finished / r.eligible) * 100 : 0)) || 0,
    }))
    .sort((a, b) => b.pct - a.pct);
  const dims = live.dimensions.map((d) => ({
    dimension: d.dimension, theta: d.theta ?? d.theta_mean, people: d.people }));
  const worst = dims.length ? Math.min(...dims.map((d) => d.theta)) : 0;
  const best = dims.length ? Math.max(...dims.map((d) => d.theta)) : 1;
  return (
    <div style={{ display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr)" }}>
      <section style={S.card}>
        <div style={S.cardHead}>{t.participation} · {t.byUnit}</div>
        <div style={S.list}>
          {rows.map((r) => (
            <div key={r.unit} style={S.partRow}>
              <span style={S.partName}>{r.unit}</span>
              <span style={S.barTrack}>
                <span style={{ ...S.barFill, width: `${r.pct}%`,
                               background: r.pct >= 50 ? GOOD : r.pct >= 30 ? WARN : ACCENT }} />
              </span>
              <span style={S.partPct}>{lang === "tr" ? `%${r.pct.toFixed(0)}` : `${r.pct.toFixed(0)}%`}</span>
              <span style={S.mono}>{r.finished}/{r.eligible}</span>
            </div>
          ))}
        </div>
        <p style={S.note}>{plural(t, "belowThreshold", live.below).replace("{n}", live.below)}</p>
      </section>

      <section style={S.card}>
        <div style={S.cardHead}>{t.weakest}</div>
        <p style={S.hint}>{t.weakestHint}</p>
        <div style={S.list}>
          {[...dims].sort((a, b) => a.theta - b.theta).map((d) => {
            const span = best - worst || 1;
            const frac = (d.theta - worst) / span;
            return (
              <div key={d.dimension} style={S.partRow}>
                <span style={S.partName}>
                  <span style={S.rowGlyph}><Icon name={d.dimension} size={16} /></span>
                  {t.dims[d.dimension] ?? d.dimension}
                </span>
                <span style={S.barTrack}>
                  <span style={{ ...S.barFill, width: `${20 + frac * 80}%`,
                                 background: d.theta < 0 ? ACCENT : d.theta < 0.5 ? WARN : GOOD }} />
                </span>
                <span style={S.partPct}>{lang === "tr" ? d.theta.toFixed(2).replace(".", ",") : d.theta.toFixed(2)}</span>
                <span style={S.mono}>{d.people}</span>
              </div>
            );
          })}
        </div>
      </section>

      <Interventions t={t} lang={lang} offline={offline} />
      <HintExperiment t={t} lang={lang} offline={offline} />
      <TwinAccuracy t={t} lang={lang} offline={offline} />
    </div>
  );
}

const SAMPLE_ACCURACY = {
  public: false, threshold: 10, people: 412,
  twin: { n: 9840, brier: 0.187, reliability: 0.006, resolution: 0.051, uncertainty: 0.232 },
};

/* How well the twins predict the campus, and whether everyone sees it. */
function TwinAccuracy({ t, lang, offline }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_ACCURACY); return; }
    try { setData(await admin.twinAccuracy()); } catch (e) { setFlash(e.message); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);
  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="twin-accuracy">
        <div style={S.cardHead}>{t.twinAccHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }
  const num = (x, d = 3) => (lang === "tr" ? x.toFixed(d).replace(".", ",") : x.toFixed(d));
  const flip = async () => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true);
    try { await admin.putSetting("twin_accuracy_public", !data.public); await load(); setFlash(t.saved); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  return (
    <section style={S.card} data-panel="twin-accuracy">
      <div style={S.cardHead}>{t.twinAccHead}</div>
      {data.twin ? (
        <div style={S.list}>
          {[[t.twinAccSteps, data.twin.n.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB")],
            [t.twinAccBrier, num(data.twin.brier)],
            [t.twinAccRel, num(data.twin.reliability)],
            [t.twinAccRes, num(data.twin.resolution)],
            [t.twinAccUnc, num(data.twin.uncertainty)]].map(([k, v]) => (
            <div key={k} style={S.accRow}><span>{k}</span><span style={S.accValue}>{v}</span></div>
          ))}
        </div>
      ) : (
        <p style={S.hint}>{t.twinAccFew.replace("{n}", data.threshold)}</p>
      )}
      <p style={S.note}>{t.twinAccWhat}</p>
      <div style={S.actions}>
        <button onClick={flip} disabled={busy} data-action="twin-public"
          aria-pressed={data.public}
          style={{ ...(data.public ? S.ghost : S.primary), ...(busy ? S.disabled : null) }}>
          {data.public ? t.twinAccHide : t.twinAccShow}
        </button>
        <span style={S.hint}>{data.public ? t.twinAccIsPublic : t.twinAccIsPrivate}</span>
        {flash && <span style={S.flash}>{flash}</span>}
      </div>
    </section>
  );
}

/* ------------------------------ social media ------------------------------- */

/* What the text of a shared card says and names: the university's and the
   centre's accounts on X and Instagram, where a user name written in a post
   becomes a mention, the tags under a post, and the sentences of the text. A
   card made after a change says what they say then. */
const SOCIAL_ACCOUNTS = ["sdu", "yazem"];
const SOCIAL_PLATFORMS = ["x", "instagram"];
const SOCIAL_TAG_PLATFORMS = ["linkedin", "x", "instagram", "facebook"];
const SOCIAL_LANGS = ["tr", "en"];
/* Each sentence, and the names in braces it may use (as server/social.py). */
const SOCIAL_TEXT_WORDS = {
  level: ["n", "name"], tier: ["area", "tier"], mark: ["name"], medal: ["group", "name"],
  contest: ["name"], twin: ["n", "name"], twin_best: ["area"], source: [], source_x: [],
};
const SOCIAL_TEXT_KEYS = Object.keys(SOCIAL_TEXT_WORDS);
const SHARE_KIT = shareKit(React);
const byLang = (make) => Object.fromEntries(SOCIAL_LANGS.map((l) => [l, make(l)]));
const SAMPLE_SOCIAL = {
  accounts: Object.fromEntries(SOCIAL_ACCOUNTS.map((a) => [a, Object.fromEntries(
    SOCIAL_PLATFORMS.map((p) => [p, ""]))])),
  hashtags: { tr: "#YapayZekaOkuryazarlığı #SDÜ #YAZEM", en: "#AILiteracy #SDU #AIARC" },
  platform_tags: Object.fromEntries(SOCIAL_TAG_PLATFORMS.map((p) => [p, ""])),
  texts: byLang(() => Object.fromEntries(SOCIAL_TEXT_KEYS.map((k) => [k, ""]))),
  text_defaults: byLang((l) => ({ ...SHARE_KIT.SHARE_TEXT[l].texts })),
  updated_at: null,
};

function socialForm(d) {
  return {
    accounts: Object.fromEntries(SOCIAL_ACCOUNTS.map((a) => [a, Object.fromEntries(
      SOCIAL_PLATFORMS.map((p) => [p, d?.accounts?.[a]?.[p] ?? ""]))])),
    hashtags: byLang((l) => d?.hashtags?.[l] ?? ""),
    platform_tags: Object.fromEntries(SOCIAL_TAG_PLATFORMS.map((p) => [p, d?.platform_tags?.[p] ?? ""])),
    texts: byLang((l) => Object.fromEntries(SOCIAL_TEXT_KEYS.map((k) => [k, d?.texts?.[l]?.[k] ?? ""]))),
  };
}

/* What is typed, as the server will keep it, for the preview. */
function socialShown(form) {
  const at = (v) => {
    const x = v.trim().replace(/\s+/g, " ");
    return x ? (x.startsWith("@") ? x : `@${x}`) : "";
  };
  const tags = (v) => v.split(/[\s,;]+/).map((w) => w.replace(/^#+/, "")).filter(Boolean)
    .map((w) => `#${w}`).join(" ");
  return {
    accounts: Object.fromEntries(SOCIAL_ACCOUNTS.map((a) => [a, Object.fromEntries(
      SOCIAL_PLATFORMS.map((p) => [p, at(form.accounts[a][p])]))])),
    hashtags: byLang((l) => tags(form.hashtags[l])),
    platform_tags: Object.fromEntries(SOCIAL_TAG_PLATFORMS.map((p) => [p, tags(form.platform_tags[p])])),
    texts: byLang((l) => Object.fromEntries(SOCIAL_TEXT_KEYS.map(
      (k) => [k, form.texts[l][k].replace(/\s+/g, " ").trim()]))),
  };
}

/* The length X counts: any address as 23 characters. */
function xLength(text) {
  return [...text.replace(/https?:\/\/\S+/g, "x".repeat(23))].length;
}

/* A made-up achievement of each kind, and a made-up twin, for the preview. */
const SOCIAL_SAMPLE = {
  tr: {
    caption: { level: "Seviye", tier: "Alan seviyesi", mark: "Nadir işaret", contest: "Yarışma rozeti" },
    level: { n: 3, name: "Denetleyen", sub: "Seviye 3" },
    tier: { area: "Doğrulama ve Halüsinasyon Tespiti", tier: "Sağlam" },
    mark: { name: "Dürüst Tereddüt",
            what: "Yanıldığın on adımda bunun önceden sezilip düşük bir güven (%50 ya da %60) seçilmesi. Bilmediğini bilmenin karşılığıdır." },
    medal: { group: "Süper Madalya", name: "Kampüs Doğrulama Haftası",
             what: "Doğrulama haftasında beş vakanın tamamlanması." },
    contest: { name: "Bahar Doğrulama Yarışması" },
    areas: {
      prompt_design: "Görev ve Prompt Tasarımı", verification: "Doğrulama ve Halüsinasyon Tespiti",
      integrity: "Atıf ve Akademik Dürüstlük", privacy: "Veri Mahremiyeti",
      manipulation: "Manipülasyon Direnci", op_security: "Kurumsal Bilgi Güvenliği",
      boundaries: "Sınır ve Yanlılık Bilinci",
    },
    short: {
      prompt_design: "Prompt", verification: "Doğrulama", integrity: "Atıf", privacy: "Mahremiyet",
      manipulation: "Manipülasyon", op_security: "Güvenlik", boundaries: "Sınırlar",
    },
    tiers: ["Temel", "Sağlam", "Usta"],
  },
  en: {
    caption: { level: "Level", tier: "Area level", mark: "Rare mark", contest: "Contest badge" },
    level: { n: 3, name: "Reviewer", sub: "Level 3" },
    tier: { area: "Verification and Hallucination Detection", tier: "Solid" },
    mark: { name: "Honest Doubt",
            what: "On ten steps you got wrong, sense it beforehand and choose a low confidence (50% or 60%). It rewards knowing what you do not know." },
    medal: { group: "Super Medal", name: "Campus Verification Week",
             what: "Complete five cases in verification week." },
    contest: { name: "Spring Verification Contest" },
    areas: {
      prompt_design: "Task and Prompt Design", verification: "Verification and Hallucination Detection",
      integrity: "Citation and Academic Integrity", privacy: "Data Privacy",
      manipulation: "Manipulation Resistance", op_security: "Institutional Information Security",
      boundaries: "Limits and Bias Awareness",
    },
    short: {
      prompt_design: "Prompt", verification: "Verify", integrity: "Integrity", privacy: "Privacy",
      manipulation: "Manipulation", op_security: "Security", boundaries: "Limits",
    },
    tiers: ["Basic", "Solid", "Expert"],
  },
};
const SOCIAL_SAMPLE_TWIN = [
  ["prompt_design", 0.71, 14, 1], ["verification", 0.82, 22, 2], ["integrity", 0.64, 11, 0],
  ["privacy", 0.58, 9, 0], ["manipulation", 0.49, 6, 0], ["op_security", 0, 0, 0],
  ["boundaries", 0.55, 7, 0],
];

function socialSpec(kind, lang) {
  const x = SOCIAL_SAMPLE[lang] ?? SOCIAL_SAMPLE.tr;
  if (kind === "twin") {
    return {
      type: "twin", level: x.level.n, levelName: x.level.name, levelArt: artSrc("level", x.level.n),
      areas: SOCIAL_SAMPLE_TWIN.map(([key, p, n, tier]) => ({
        key, label: x.areas[key], short: x.short[key], p, n,
        tierName: tier ? x.tiers[tier - 1] : null })),
      avatar: null, initials: lang === "en" ? "FL" : "AS", tone: "#C46A5E",
    };
  }
  const base = { type: "achievement", kind };
  if (kind === "level") {
    return { ...base, art: artSrc("level", x.level.n), caption: x.caption.level, title: x.level.name,
             sub: x.level.sub, vars: { n: x.level.n, name: x.level.name } };
  }
  if (kind === "tier") {
    return { ...base, art: artSrc("dim", "verification"), caption: x.caption.tier, title: x.tier.area,
             sub: x.tier.tier, vars: { area: x.tier.area, tier: x.tier.tier } };
  }
  if (kind === "mark") {
    return { ...base, art: artSrc("mark", "honest_doubt"), caption: x.caption.mark, title: x.mark.name,
             what: x.mark.what, vars: { name: x.mark.name, group: x.caption.mark } };
  }
  if (kind === "medal") {
    return { ...base, art: artSrc("medal", "super"), caption: x.medal.group, title: x.medal.name,
             what: x.medal.what, vars: { name: x.medal.name, group: x.medal.group } };
  }
  return { ...base, art: artSrc("mark", "custom"), caption: x.caption.contest, title: x.contest.name,
           vars: { name: x.contest.name } };
}

/* The card a person would see for the sample, drawn as their share window
   draws it. */
function SocialCard({ t, kind, lang }) {
  const [png, setPng] = useState(null);
  useEffect(() => {
    let stop = false;
    setPng(null);
    (async () => {
      const canvas = document.createElement("canvas");
      const spec = socialSpec(kind, lang);
      const opts = { lang, url: SHARE_KIT.platformUrl(), name: null };
      try {
        if (spec.type === "twin") await SHARE_KIT.drawTwin(canvas, spec, opts);
        else await SHARE_KIT.drawAchievement(canvas, spec, opts);
      } catch { /* a card half drawn is still shown */ }
      if (!stop) setPng(canvas.toDataURL("image/png"));
    })();
    return () => { stop = true; };
  }, [kind, lang]);
  return png ? (
    <img src={png} alt={t.socialPreviewCard} style={S.socialCard} data-field="social-preview-card"
      data-kind={kind} data-lang={lang} />
  ) : <div style={{ ...S.socialCard, aspectRatio: "1200 / 630" }} data-field="social-preview-card" />;
}

function SocialMedia({ t, lang, narrow, live, offline }) {
  const canWrite = live.who.can_write;
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);       // { field, text }
  const [flash, setFlash] = useState(null);
  const [preview, setPreview] = useState("x");
  const [previewLang, setPreviewLang] = useState(lang === "en" ? "en" : "tr");
  const [previewKind, setPreviewKind] = useState("level");
  const [textLang, setTextLang] = useState(lang === "en" ? "en" : "tr");
  const [window_, setWindow] = useState(false);

  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_SOCIAL); setForm(socialForm(SAMPLE_SOCIAL)); return; }
    try {
      const d = await admin.social();
      setData(d); setForm(socialForm(d)); setError(null);
    } catch (e) { setError({ field: null, text: e.message }); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  if (!form) {
    return (
      <section style={S.card} data-panel="social">
        <div style={S.cardHead}>{t.socialHead}</div>
        <p style={S.hint}>{error ? error.text : t.loading}</p>
      </section>
    );
  }
  const changed = JSON.stringify(form) !== JSON.stringify(socialForm(data));
  const edit = (change) => { setFlash(null); setForm((f) => change(f)); };
  const setAccount = (a, p, v) => edit((f) => ({ ...f, accounts: { ...f.accounts, [a]: { ...f.accounts[a], [p]: v } } }));
  const setTags = (l, v) => edit((f) => ({ ...f, hashtags: { ...f.hashtags, [l]: v } }));
  const setPlatformTags = (p, v) => edit((f) => ({ ...f, platform_tags: { ...f.platform_tags, [p]: v } }));
  const setText = (l, k, v) => edit((f) => ({ ...f, texts: { ...f.texts, [l]: { ...f.texts[l], [k]: v } } }));
  const save = async () => {
    setBusy(true); setError(null); setFlash(null);
    try {
      if (offline) { setFlash(t.notSaved); return; }
      const d = await admin.putSocial(form);
      setData(d); setForm(socialForm(d)); setFlash(t.socialSaved);
    } catch (e) {
      const d = e.detail;
      const field = d?.field ?? null;
      // A sentence turned down in the other language is shown in its own.
      const inLang = /^texts\.(tr|en)\./.exec(field ?? "");
      if (inLang) setTextLang(inLang[1]);
      setError({ field, text: d?.message ?? e.message });
    } finally { setBusy(false); }
  };
  const fieldError = (field) => error?.field === field && (
    <div style={S.errline} role="alert" data-error={field}>{error.text}</div>
  );
  const defaults = data?.text_defaults ?? SAMPLE_SOCIAL.text_defaults;
  const shown = socialShown(form);
  const spec = socialSpec(previewKind, previewLang);
  const text = SHARE_KIT.shareText(spec, previewLang, SHARE_KIT.platformUrl(), shown, preview);
  const xCount = xLength(text);
  const uses = (k) => (SOCIAL_TEXT_WORDS[k].length
    ? t.socialTextUses.replace("{list}", SOCIAL_TEXT_WORDS[k]
      .map((w) => `{${w}} ${t.socialWord[w === "name" && (k === "level" || k === "twin")
        ? "levelName" : w]}`).join(", "))
    : t.socialTextNone);

  return (
    <section style={S.card} data-panel="social">
      <div style={S.cardHead}>{t.socialHead}</div>
      <p style={S.note}>{t.socialLede}</p>
      {!canWrite && <p style={S.hint} data-readonly="social">{t.socialReadOnly}</p>}

      <div style={S.socialSub}>{t.socialAccountsHead}</div>
      <div style={{ ...S.socialGrid, gridTemplateColumns: narrow ? "1fr" : "minmax(130px, 170px) 1fr 1fr" }}>
        {!narrow && (
          <>
            <span />
            {SOCIAL_ACCOUNTS.map((a) => <span key={a} style={S.socialCol}>{t.socialAccount[a]}</span>)}
          </>
        )}
        {SOCIAL_PLATFORMS.map((p) => (
          <React.Fragment key={p}>
            <div style={S.socialPlatform}>
              <span style={S.fieldCap}>{t.socialPlatform[p]}</span>
              <span style={S.socialHelp}>{t.socialHelp[p]}</span>
            </div>
            {SOCIAL_ACCOUNTS.map((a) => (
              <label key={a} style={S.formField}>
                {narrow && <span style={S.socialHelp}>{t.socialAccount[a]}</span>}
                <input value={form.accounts[a][p]} disabled={!canWrite} maxLength={120}
                  onChange={(e) => setAccount(a, p, e.target.value)}
                  placeholder={t.socialPlaceholder[p]} autoCapitalize="none" spellCheck={false}
                  aria-label={`${t.socialAccount[a]} · ${t.socialPlatform[p]}`}
                  style={S.formInput} data-field={`social-${a}-${p}`} />
                {fieldError(`${a}.${p}`)}
              </label>
            ))}
          </React.Fragment>
        ))}
      </div>
      <p style={S.hint}>{t.socialAccountNote}</p>

      <div style={S.socialSub}>{t.socialTags}</div>
      <div style={S.fieldCap}>{t.socialTagsCommon}</div>
      <div style={S.formGrid}>
        {SOCIAL_LANGS.map((l) => (
          <label key={l} style={S.formField}>
            <span style={S.socialHelp}>{l === "tr" ? t.socialTagsTr : t.socialTagsEn}</span>
            <input value={form.hashtags[l]} disabled={!canWrite} maxLength={400}
              onChange={(e) => setTags(l, e.target.value)} spellCheck={false}
              style={S.formInput} data-field={`social-tags-${l}`} />
            {fieldError(`hashtags.${l}`)}
          </label>
        ))}
      </div>
      <div style={{ ...S.fieldCap, marginTop: 12 }}>{t.socialPlatformTags}</div>
      <div style={{ ...S.formGrid, gridTemplateColumns: narrow ? "1fr" : "1fr 1fr" }}>
        {SOCIAL_TAG_PLATFORMS.map((p) => (
          <label key={p} style={S.formField}>
            <span style={S.socialHelp}>{t.socialPlatform[p]}</span>
            <input value={form.platform_tags[p]} disabled={!canWrite} maxLength={400}
              onChange={(e) => setPlatformTags(p, e.target.value)} spellCheck={false}
              style={S.formInput} data-field={`social-ptags-${p}`} />
            {fieldError(`platform_tags.${p}`)}
          </label>
        ))}
      </div>
      <p style={S.hint}>{t.socialPlatformTagsHelp}</p>
      <p style={S.hint}>{t.socialTagsHelp}</p>

      <div style={S.socialSub}>{t.socialTexts}</div>
      <p style={S.hint}>{t.socialTextsHelp}</p>
      <div style={{ ...S.chips, margin: "8px 0" }} role="radiogroup" aria-label={t.socialTexts}>
        {SOCIAL_LANGS.map((l) => (
          <button key={l} type="button" role="radio" aria-checked={textLang === l} data-text-lang={l}
            onClick={() => setTextLang(l)}
            style={{ ...S.chip, ...S.chipSmall, ...(textLang === l ? S.chipOn : null) }}>
            {t.socialPreviewLang[l]}</button>
        ))}
      </div>
      <div style={S.socialTexts} data-texts={textLang}>
        {SOCIAL_TEXT_KEYS.map((k) => (
          <label key={k} style={{ ...S.socialTextRow,
                                  gridTemplateColumns: narrow ? "1fr" : "minmax(160px, 220px) 1fr" }}>
            <span style={S.socialPlatform}>
              <span style={S.fieldCap}>{t.socialTextKey[k]}</span>
              <span style={S.socialHelp}>{uses(k)}</span>
            </span>
            <span style={S.formField}>
              <input value={form.texts[textLang][k]} disabled={!canWrite} maxLength={400}
                onChange={(e) => setText(textLang, k, e.target.value)}
                placeholder={defaults?.[textLang]?.[k] ?? ""} lang={textLang}
                style={S.formInput} data-field={`social-text-${textLang}-${k}`} />
              {fieldError(`texts.${textLang}.${k}`)}
            </span>
          </label>
        ))}
      </div>

      {error && !error.field && <div style={S.errline} role="alert">{error.text}</div>}
      {canWrite && (
        <div style={S.actions}>
          <button onClick={save} disabled={busy || !changed} data-action="social-save"
            style={{ ...S.primary, ...(busy || !changed ? S.disabled : null) }}>{t.socialSave}</button>
          {flash && <span style={S.flash} role="status">{flash}</span>}
        </div>
      )}
      {data?.updated_at && (
        <p style={S.hint} data-updated-at={data.updated_at}>
          {t.socialUpdated.replace("{d}", when(data.updated_at, lang))}</p>
      )}

      <div style={S.socialPreview} data-panel="social-preview">
        <div style={S.fieldCap}>{t.socialPreview}</div>
        <p style={S.hint}>{t.socialPreviewHelp}</p>
        <div style={{ ...S.chips, margin: "8px 0" }}>
          {Object.keys(t.socialPreviewKind).map((k) => (
            <button key={k} type="button" aria-pressed={previewKind === k} data-preview-kind={k}
              onClick={() => setPreviewKind(k)}
              style={{ ...S.chip, ...S.chipSmall, ...(previewKind === k ? S.chipOn : null) }}>
              {t.socialPreviewKind[k]}</button>
          ))}
        </div>
        <div style={{ ...S.chips, margin: "0 0 10px" }}>
          {SHARE_KIT.TEXT_PLATFORMS.map((on) => (
            <button key={on} type="button" aria-pressed={preview === on} data-preview={on}
              onClick={() => setPreview(on)}
              style={{ ...S.chip, ...S.chipSmall, ...(preview === on ? S.chipOn : null) }}>
              {SHARE_KIT.SHARE_TEXT[lang === "en" ? "en" : "tr"].platforms[on]}</button>
          ))}
          <span style={{ width: 8 }} />
          {SOCIAL_LANGS.map((l) => (
            <button key={l} type="button" aria-pressed={previewLang === l} data-preview-lang={l}
              onClick={() => setPreviewLang(l)}
              style={{ ...S.chip, ...S.chipSmall, ...(previewLang === l ? S.chipOn : null) }}>
              {t.socialPreviewLang[l]}</button>
          ))}
        </div>
        <div style={{ ...S.socialShow, gridTemplateColumns: narrow ? "1fr" : "minmax(0, 1.1fr) minmax(0, 1fr)" }}>
          <SocialCard t={t} kind={previewKind} lang={previewLang} />
          <div>
            <pre style={S.socialText} data-field="social-preview-text" lang={previewLang}>{text}</pre>
            {preview === "x" && (
              <p style={xCount > 280 ? S.socialOver : S.hint} data-x-count={xCount}>
                {xCount > 280 ? t.socialXOver : t.socialXCount.replace("{n}", xCount)}</p>
            )}
          </div>
        </div>
        <div style={S.actions}>
          <button type="button" style={S.ghost} data-action="social-preview-open"
            onClick={() => setWindow(true)}>{t.socialPreviewOpen}</button>
        </div>
      </div>
      {window_ && (
        <SHARE_KIT.ShareDialog spec={spec} lang={previewLang} name={t.socialSampleName}
          social={shown} onClose={() => setWindow(false)} />
      )}
    </section>
  );
}

/* ----------------------------- shared helpers ------------------------------ */

function when(iso, lang) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(lang === "tr" ? "tr-TR" : "en-GB",
    { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
}

function day(iso, lang) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(lang === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long" });
}

const pctText = (x, lang) => (lang === "tr" ? `%${Math.round(x * 100)}` : `${Math.round(x * 100)}%`);

/* A share as signed percentage points: +4,1 or −0,6. */
function signed(x, lang, digits = 1) {
  const v = x * 100;
  const body = Math.abs(v).toFixed(digits);
  const text = lang === "tr" ? body.replace(".", ",") : body;
  if (Number(body) === 0) return text;
  return (v > 0 ? "+" : "−") + text;
}

/* Opening a live case for correction. The editor is another screen of the
   same application, so the panel hands over by address. */
function useRevise(t, offline) {
  const [note, setNote] = useState(null);
  const open = async (key, request) => {
    setNote(null);
    if (offline) { setNote({ key, text: t.notSaved }); return; }
    try {
      const r = await request();
      if (r.existing && !r.mine) {
        setNote({ key, id: r.id, text: t.editingBy.replace("{who}", r.author ?? "—") });
        return;
      }
      window.location.hash = `vaka-yaz/${r.id}`;
    } catch (e) {
      setNote({ key, text: e.status === 403 ? t.editNeedsAuthor : e.message });
    }
  };
  // A case in two languages is corrected one language at a time.
  const start = (key, locale) => open(key, () => admin.revise(key, locale));
  // A case in one language can be given its version in the other.
  start.add = (key, locale) => open(key, () => admin.translate(key, locale));
  return [start, note];
}

/* The buttons that open a case's language versions. Each version is corrected
   on its own; with canAdd, a case written in one language can also be given
   its version in the other. The versions are one case. */
function CaseVersions({ t, caseKey, locales, revise, canAdd = false }) {
  const have = ["tr", "en"].filter((l) => (locales ?? []).includes(l));
  const missing = canAdd && have.length ? ["tr", "en"].filter((l) => !have.includes(l)) : [];
  return (
    <span style={S.versionActions} data-case-versions={have.join(" ") || undefined}>
      {have.length < 2 ? (
        <button onClick={() => revise(caseKey, have[0])} style={S.smallGhost}
          title={t.editCaseHint} data-action="revise-case">{t.editCase}</button>
      ) : have.map((l) => (
        <button key={l} onClick={() => revise(caseKey, l)} style={S.smallGhost}
          title={t.editCaseHint} data-action="revise-case" data-locale={l}>
          {t.editVersion[l]}
        </button>
      ))}
      {missing.map((l) => (
        <button key={l} onClick={() => revise.add(caseKey, l)} style={S.smallGhost}
          title={t.addVersionHint} data-action="add-version" data-locale={l}>
          {t.addVersion[l]}
        </button>
      ))}
    </span>
  );
}

function ReviseNote({ t, note, caseKey }) {
  if (!note || note.key !== caseKey) return null;
  return (
    <p style={S.hint} role="status" data-revise-note>
      {note.text}
      {note.id && <> <a href={`#vaka-yaz/${note.id}`} style={S.inlineLink}>{t.openDraft}</a></>}
    </p>
  );
}

/* ------------------------------ sample data ------------------------------ */

const SAMPLE_DRAFTS = {
  in_review: 2,
  approved: [
    { id: 41, case_key: "2026-W34-fabricated-citation", version: 2, title: "Var Olmayan Kaynak",
      type: "weekly", steps: 3, author_name: "Yönetici Kişi", reviewer_name: "Enes Şenol",
      updated_at: "2026-10-17T16:20:00+03:00", origin: "revision", base_version: 0 },
    { id: 44, case_key: "ornek-ice-aktarma-01", version: 1, title: "Örnek: Dosyadan Gelen Vaka",
      type: "open", steps: 3, author_name: "Yönetici Kişi", reviewer_name: "Enes Şenol",
      updated_at: "2026-10-17T17:05:00+03:00", origin: "import", base_version: null },
  ],
};

/* Sample people, for the panel without a server. */
const SAMPLE_PEOPLE = {
  queue: {
    waiting: 2,
    items: [
      { id: 901, person_id: 41, first: true, own: false, state: "pending",
        submitted_at: "2026-10-18T09:12:00+03:00", fields: ["given_name", "family_name", "username", "unit_id", "bio"],
        warnings: [{ field: "bio", code: "social", detail: "instagram" }],
        person: { status: "active", rejected_before: 0 }, before: null,
        after: { given_name: "Ece", family_name: "Kara", title: null, username: "ece.kara",
                 faculty: "Mühendislik ve Doğa Bilimleri Fakültesi", department: "Bilgisayar Mühendisliği",
                 role: "student", bio: "Veri bilimiyle ilgileniyorum. Instagram: ece.k" } },
      { id: 902, person_id: 42, first: false, own: false, state: "pending",
        submitted_at: "2026-10-18T14:40:00+03:00", fields: ["username", "bio"],
        warnings: [{ field: "bio", code: "word", detail: "salak" }],
        person: { status: "active", rejected_before: 1 },
        before: { given_name: "Kerem", family_name: "Sarı", title: null, username: "kerem_s",
                  faculty: "Hukuk Fakültesi", department: null, role: "student", bio: "Hukuk ve teknoloji." },
        after: { given_name: "Kerem", family_name: "Sarı", title: null, username: "kerem.sari",
                 faculty: "Hukuk Fakültesi", department: null, role: "student",
                 bio: "Hukuk ve teknoloji. Salak sorular da sorarım." } },
    ],
  },
  decided: [],
  people: [
    { person_id: 53, name: "Murat Kılıç", given_name: "Murat", family_name: "Kılıç",
      username: "murat.kilic", email: "ornek.akademisyen@sdu.edu.tr", role: "academic",
      title: "drogruyesi", title_label: "Dr. Öğr. Üyesi", unit_id: 3,
      faculty: "Mühendislik ve Doğa Bilimleri Fakültesi", department: "Bilgisayar Mühendisliği",
      bio: "Veri analitiği üzerine çalışıyorum.", status: "active", approved: true, admin: false,
      waiting: false, avatar: null, suspension: null },
    { person_id: 51, name: "Deniz Yılmaz", given_name: "Deniz", family_name: "Yılmaz",
      username: "deniz.y", email: "ornek.ogrenci1@stud.sdu.edu.tr", role: "student",
      title: null, title_label: null, unit_id: 7, bio: null,
      faculty: "İktisadi ve İdari Bilimler Fakültesi", department: null, status: "suspended",
      approved: true, admin: false, waiting: false, avatar: null,
      suspension: { starts_at: "2026-10-17T10:00:00+03:00", ends_at: "2026-10-24T10:00:00+03:00",
                    reason: "Biyografi alanına üç kez reklam bağlantısı eklendi.", note: "İki kez uyarıldı." } },
    { person_id: 52, name: "Lale Su", given_name: "Lale", family_name: "Su", username: "lale.su",
      email: "ornek.ogrenci2@stud.sdu.edu.tr", role: "student", title: null, title_label: null,
      unit_id: 9, bio: null, faculty: "Eğitim Fakültesi", department: null, status: "active",
      approved: true, admin: false, waiting: true, avatar: null, suspension: null },
  ],
};

/* Without a server: two made-up attempts at the first cases on offer. */
function sampleAttempts(cases) {
  const at = (h) => new Date(Date.now() - h * 3600e3).toISOString();
  return (cases ?? []).slice(0, 2).map((c, n) => ({
    case_key: c.key, title: c.title ?? c.key, locale: "tr",
    started_at: at(26 - n * 20), finished_at: n ? null : at(25.9), flagged: false }));
}

const SAMPLE_PROFILE_OPTIONS = {
  titles: [
    { code: "prof", label: "Prof. Dr.", active: true },
    { code: "docdr", label: "Doç. Dr.", active: true },
    { code: "drogruyesi", label: "Dr. Öğr. Üyesi", active: true },
    { code: "arsgor", label: "Arş. Gör.", active: true },
    { code: "idari", label: "İdari Personel", active: true },
  ],
  units: [
    { id: 2, name: "Mühendislik ve Doğa Bilimleri Fakültesi", selectable: false,
      children: [{ id: 3, name: "Bilgisayar Mühendisliği" },
                 { id: 4, name: "Elektrik-Elektronik Mühendisliği" }] },
    { id: 7, name: "İktisadi ve İdari Bilimler Fakültesi", selectable: true, children: [] },
    { id: 9, name: "Eğitim Fakültesi", selectable: true, children: [] },
    { id: 10, name: "Bilgi İşlem Daire Başkanlığı", selectable: true, children: [] },
  ],
  bio_max: 160,
};

const SAMPLE_CASE_REPORTS = {
  open_total: 3, medal: { active: true, name: "Katkı" },
  cases: [
    { case_key: "2026-W34-fabricated-citation", title: "Var Olmayan Kaynak", open: 2, reports: [
      { id: 11, step_key: "st2", step_index: 2, variant_key: "B", case_version: null,
        kind: "source", role: "student", state: "open",
        body: "İkinci künyedeki cilt numarası derginin sitesindekiyle aynı değil.",
        created_at: "2026-10-17T10:12:00+03:00", closed_at: null, close_note: null,
        show_name: true, reporter: { name: "Elif Aydın", username: "elif.aydin" },
        medal: { held: false, possible: true } },
      { id: 12, step_key: null, step_index: null, variant_key: "A", case_version: null,
        kind: "wording", role: "academic", state: "open",
        body: "Bağlamın ikinci cümlesi yarım kalmış gibi okunuyor.",
        created_at: "2026-10-16T15:40:00+03:00", closed_at: null, close_note: null },
    ] },
    { case_key: "core-01-family-health-query", title: "Annenin Tahlil Sonucu", open: 1, reports: [
      { id: 9, step_key: "st1", step_index: 1, variant_key: "C", case_version: 2,
        kind: "answer_key", role: "student", state: "open",
        body: "Doğum tarihini işaretlediğim hâlde eksik saydı.",
        created_at: "2026-10-15T09:05:00+03:00", closed_at: null, close_note: null },
    ] },
  ],
};

const SAMPLE_CLOSED_REPORTS = {
  open_total: 3,
  cases: [
    { case_key: "2026-W35-voice-clone", title: "Sesi Tanıdık Gelen Arama", open: 0, reports: [
      { id: 4, step_key: "st3", step_index: 3, variant_key: "A", case_version: null,
        kind: "wording", role: "admin_staff", state: "fixed",
        body: "Üçüncü adımda “aramayı sonlandır” seçeneği iki kez yazılmış.",
        created_at: "2026-10-09T11:30:00+03:00", closed_at: "2026-10-10T09:00:00+03:00",
        close_note: "Yinelenen seçenek çıkarıldı, teşekkürler." },
    ] },
  ],
};

const SAMPLE_IMPORT = [
  { file: "yeni-vakalar/ornek-01.tr.yaml", key: "ornek-ice-aktarma-01",
    title: "Örnek: Dosyadan Gelen Vaka", draft_id: 51, status: "in_review", revision: false,
    problems: [] },
  { file: "yeni-vakalar/ornek-02.tr.yaml", key: "ornek-ice-aktarma-02",
    title: "Örnek: Eksik Alanlı Vaka", draft_id: 52, status: "draft", revision: false,
    problems: ["st1: Puan 1 ile 10 arasında olmalı.",
               "st3: Örnek cevap yok, bu yüzden kurallar sınanamıyor."] },
  { file: "notlar.txt", status: "rejected",
    problems: ["Yalnızca .yaml, .yml, .json ya da .zip dosyası alınır."] },
];

const SAMPLE_LOOP = {
  threshold: 10, focus: null,
  cards: [
    { kind: "weakest", dimension: "op_security", chance: 0.41, people: 380 },
    { kind: "overconfident", dimension: "verification", people: 214,
      confidence: 0.81, hit_rate: 0.62 },
    { kind: "review_wave", dimension: "privacy", people: 37 },
  ],
};

const SAMPLE_HINT = {
  running: true, threshold: 0.45, min_people: 20, pairs: 38,
  arms: { hint: { people: 46, steps: 131, gain: 0.052, hit_rate: 0.48 },
          control: { people: 44, steps: 127, gain: 0.011, hit_rate: 0.41 } },
  difference: { value: 0.041, low: -0.006, high: 0.088 },
};

/* ----------------------------- problem reports ---------------------------- */

const REPORT_TONE = { answer_key: ACCENT, source: WARN, wording: MUTED, technical: MUTED,
                      other: MUTED };

function CaseReports({ t, lang, offline, onCount }) {
  const [view, setView] = useState("open");
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [notes, setNotes] = useState({});
  const [medals, setMedals] = useState({});
  const [bulk, setBulk] = useState(null);
  const [busy, setBusy] = useState(false);
  const [revise, revising] = useRevise(t, offline);

  const load = React.useCallback(async () => {
    if (offline) { setData(view === "open" ? SAMPLE_CASE_REPORTS : SAMPLE_CLOSED_REPORTS); return; }
    try {
      const d = await admin.caseReports(view);
      setData(d);
      onCount?.(d.open_total);
    } catch (e) { setFlash(e.message); }
  }, [offline, view, onCount]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true); setFlash(null);
    try {
      const said = await fn();
      setBulk(null); await load();
      if (typeof said === "string") setFlash(said);
    }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  const medalName = data?.medal?.name ?? "";
  const note = (k) => (notes[k] ?? "").trim();
  const setNote = (k, v) => setNotes((m) => ({ ...m, [k]: v }));

  return (
    <section style={S.card} data-panel="case-reports">
      <div style={S.headRow}>
        <div style={{ ...S.cardHead, marginBottom: 0 }}>{t.reportsHead}</div>
        <div style={S.miniSeg} role="group" aria-label={t.reportsHead}>
          {[["open", t.reportsOpen], ["closed", t.reportsClosed]].map(([v, label]) => (
            <button key={v} aria-pressed={view === v} data-view={v}
              onClick={() => { setView(v); setData(null); setBulk(null); setFlash(null); }}
              style={{ ...S.miniBtn, ...(view === v ? S.miniOn : null) }}>{label}</button>
          ))}
        </div>
      </div>
      <p style={S.note}>{t.reportsWhat}</p>
      {flash && <p style={S.flash} role="status">{flash}</p>}
      {data && data.cases.length === 0 && (
        <p style={S.hint}>{view === "open" ? t.reportsNone : t.reportsNoneClosed}</p>
      )}
      <div style={S.list}>
        {(data?.cases ?? []).map((g) => {
          const caseNote = `case:${g.case_key}`;
          return (
            <div key={g.case_key} style={S.reportGroup} data-report-case={g.case_key}>
              <div style={S.rowTop}>
                <span style={S.caseTitleRow}>
                  <span style={S.caseTitle} data-user-content>{g.title ?? g.case_key}</span>
                  {g.open > 0 && (
                    <span style={{ ...S.pill, color: ACCENT, borderColor: ACCENT }}>
                      {t.openCount.replace("{n}", g.open)}
                    </span>
                  )}
                </span>
                <CaseVersions t={t} caseKey={g.case_key} locales={g.locales} revise={revise} />
              </div>
              <div style={S.caseMeta}>{g.case_key}</div>
              <ReviseNote t={t} note={revising} caseKey={g.case_key} />

              {g.reports.map((r) => (
                <ReportRow key={r.id} t={t} lang={lang} r={r} busy={busy}
                  bilingual={(g.locales ?? []).length > 1}
                  note={notes[r.id] ?? ""} setNote={(v) => setNote(r.id, v)}
                  medalOn={Boolean(data?.medal?.active)} medalName={medalName}
                  medal={Boolean(medals[r.id])}
                  setMedal={(v) => setMedals((m) => ({ ...m, [r.id]: v }))}
                  close={(action) => act(async () => {
                    const give = action === "fixed" && Boolean(medals[r.id]);
                    const done = await admin.closeReport(r.id, action,
                                                         action === "reopen" ? null : note(r.id), give);
                    setNote(r.id, "");
                    setMedals((m) => ({ ...m, [r.id]: false }));
                    if (done?.medal === "given") return t.medalGiven.replace("{medal}", medalName);
                    if (done?.medal === "held") return t.medalAlready.replace("{medal}", medalName);
                    return null;
                  })} />
              ))}

              {view === "open" && g.open > 1 && bulk !== g.case_key && (
                <button onClick={() => setBulk(g.case_key)} style={S.linkBtn}
                  data-action="close-case">{t.closeAll}</button>
              )}
              {bulk === g.case_key && (
                <div style={S.confirm}>
                  <p style={S.confirmBody}>{plural(t, "closeAllWhat", g.open).replace("{n}", g.open)}</p>
                  <input value={notes[caseNote] ?? ""} maxLength={500} aria-label={t.reportNote}
                    onChange={(e) => setNote(caseNote, e.target.value)} placeholder={t.reportNote}
                    style={{ ...S.input, width: "100%", marginTop: 8 }} data-field="case-note" />
                  <div style={S.actions}>
                    <button disabled={busy} style={S.smallPrimary} data-action="close-case-fixed"
                      onClick={() => act(() => admin.closeCaseReports(g.case_key, "fixed", note(caseNote)))}>
                      {t.markFixed}
                    </button>
                    <button disabled={busy} style={S.smallGhost} data-action="close-case-dismissed"
                      onClick={() => act(() => admin.closeCaseReports(g.case_key, "dismissed", note(caseNote)))}>
                      {t.markDismissed}
                    </button>
                    <button style={S.smallGhost} onClick={() => setBulk(null)}>{t.cancel}</button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ReportRow({ t, lang, r, busy, note, setNote, close, bilingual = false,
                    medalOn = false, medalName = "", medal = false, setMedal }) {
  const where = r.step_index ? t.reportStep.replace("{n}", r.step_index)
    : r.step_key ?? t.reportWhole;
  // Which language version it came from, once the case has two.
  const meta = [where, t.roles[r.role] ?? r.role, when(r.created_at, lang),
                bilingual && r.locale && t.reportFrom.replace("{l}", t.caseLangs[r.locale] ?? r.locale),
                r.variant_key && t.reportVariant.replace("{v}", r.variant_key),
                r.case_version != null && t.reportVersion.replace("{n}", r.case_version)]
    .filter(Boolean).join(" · ");
  const tone = REPORT_TONE[r.kind] ?? MUTED;
  const closedTone = r.state === "fixed" ? GOOD : MUTED;
  return (
    <div style={S.reportRow} data-report={r.id} data-state={r.state}>
      <div style={S.reportTop}>
        <span style={{ ...S.pill, color: inkOf(tone), borderColor: tone }}>
          {t.reportKinds[r.kind] ?? r.kind}
        </span>
        <span style={S.reviewMeta}>{meta}</span>
      </div>
      <p style={S.reportBody} data-user-content>{r.body}</p>
      {r.reporter ? (
        <div style={S.reporter} data-reporter="named">
          {t.reporterNamed.replace("{name}", r.reporter.name ?? "—")
            .replace("{username}", r.reporter.username ?? "—")}
        </div>
      ) : (
        <div style={{ ...S.reporter, color: MUTED, fontWeight: 400 }} data-reporter="hidden">
          {t.reporterHidden}
        </div>
      )}
      {r.state === "open" && medalOn && r.medal?.possible && (r.medal.held ? (
        <div style={S.reportMedal} data-medal="held">{t.medalHeld.replace("{medal}", medalName)}</div>
      ) : (
        <label style={S.reportMedal}>
          <input type="checkbox" checked={medal} onChange={(e) => setMedal(e.target.checked)}
            data-field="report-medal" />
          <span>{t.medalGive.replace("{medal}", medalName)}</span>
        </label>
      ))}
      {r.state === "open" ? (
        <div style={S.reportClose}>
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500}
            placeholder={t.reportNote} aria-label={t.reportNote}
            style={{ ...S.input, minHeight: 36, fontSize: 13 }} data-field="report-note" />
          <button disabled={busy} onClick={() => close("fixed")} style={S.smallPrimary}
            data-action="report-fixed">{t.markFixed}</button>
          <button disabled={busy || medal} onClick={() => close("dismissed")}
            style={{ ...S.smallGhost, ...(medal ? S.disabled : null) }}
            data-action="report-dismissed">{t.markDismissed}</button>
        </div>
      ) : (
        <div style={S.reportClose}>
          <span style={{ ...S.pill, color: closedTone, borderColor: closedTone }}>
            {t.reportStates[r.state] ?? r.state}
          </span>
          {r.close_note && <span style={S.closeNote} data-user-content>{r.close_note}</span>}
          <span style={S.reviewMeta}>{when(r.closed_at, lang)}</span>
          <button disabled={busy} onClick={() => close("reopen")} style={S.smallGhost}
            data-action="report-reopen">{t.reopen}</button>
        </div>
      )}
    </div>
  );
}

/* ----------------------- drafts and cases from files ----------------------- */

/* Approval says a case is sound; publishing it is the programme's decision,
   so the last step is taken here. */
function DraftsQueue({ t, live, offline, reload }) {
  const d = live.drafts;
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(null);
  if (!d) return null;
  const publish = async (id) => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(id); setFlash(null);
    try { await admin.publishDraft(id); setFlash(t.draftPublished); reload(); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(null); }
  };
  return (
    <section style={S.card} data-panel="drafts">
      <div style={S.cardHead}>{t.draftsHead}</div>
      {d.approved.length === 0 && <p style={S.hint}>{t.draftsNone}</p>}
      <div style={S.list}>
        {d.approved.map((x) => {
          const replaces = x.base_version !== null && x.base_version !== undefined;
          return (
            <div key={x.id} style={S.reviewRow} data-draft={x.id}>
              <div style={S.reviewMain}>
                <div style={S.rowTop}>
                  <span style={S.reviewName} data-user-content>{x.title ?? x.case_key}</span>
                  <span style={{ ...S.pill, color: ACCENT, borderColor: ACCENT }}>
                    {t.draftOrigin[x.origin] ?? x.origin}
                  </span>
                </div>
                <div style={S.reviewMeta}>
                  {x.locale && (
                    <span style={S.langChip} data-case-lang={x.locale}
                      title={t.caseLangsTitle.replace("{l}", t.caseLangs[x.locale] ?? x.locale)}>
                      {x.locale.toUpperCase()}
                    </span>
                  )}
                  {[x.case_key, t.draftVersion.replace("{n}", x.version)].join(" · ")}
                  {/* People's names are shown as they wrote them. */}
                  {x.author_name && <> · <Named text={t.draftBy} who={x.author_name} /></>}
                  {x.reviewer_name && <> · <Named text={t.draftApprovedBy} who={x.reviewer_name} /></>}
                </div>
                {replaces && <div style={S.reviewDetail}>{t.draftReplaces}</div>}
                {x.origin === "translation" && (
                  <div style={S.reviewDetail}>{t.draftAddsLanguage}</div>
                )}
              </div>
              <div style={S.reviewActions}>
                <button onClick={() => publish(x.id)} disabled={busy === x.id}
                  style={S.smallPrimary} data-action="publish-draft">
                  {busy === x.id ? "…" : t.publishDraft}
                </button>
              </div>
            </div>
          );
        })}
      </div>
      {d.in_review > 0 && <p style={S.note}>{plural(t, "draftsWaiting", d.in_review).replace("{n}", d.in_review)}</p>}
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

/* "By {who}" with the name marked as a person's own. */
function Named({ text, who }) {
  const [before, after] = text.split("{who}");
  return <>{before}<span data-user-content>{who}</span>{after}</>;
}

const IMPORT_TONE = { in_review: GOOD, draft: WARN, rejected: ACCENT };

function ImportBox({ t, offline, reload }) {
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [out, setOut] = useState(null);
  const [flash, setFlash] = useState(null);
  const pick = React.useRef(null);

  const send = async () => {
    if (!files.length) return;
    setFlash(null);
    if (offline) { setOut(SAMPLE_IMPORT); setFlash(t.notSaved); return; }
    setBusy(true);
    try {
      const r = await admin.importCases(files);
      setOut(r.results);
      setFiles([]);
      if (pick.current) pick.current.value = "";
      reload();
    } catch (e) {
      setFlash(e.status === 403 ? t.importNeedsAuthor : e.message);
    } finally { setBusy(false); }
  };
  const count = (s) => (out ?? []).filter((x) => x.status === s).length;
  return (
    <section style={S.card} data-panel="import">
      <div style={S.cardHead}>{t.importHead}</div>
      <p style={S.note}>{t.importWhat}</p>
      <div style={S.fileRow}>
        <label style={S.fileLabel} data-file>
          <input ref={pick} type="file" multiple accept=".yaml,.yml,.json,.zip"
            onChange={(e) => setFiles([...e.target.files])} style={S.fileInput}
            data-field="import-files" />
          {t.importChoose}
        </label>
        <span style={S.fileNames}>
          {files.length ? files.map((f) => f.name).join(", ") : t.importNone}
        </span>
      </div>
      <p style={S.hint}>{t.importLimits}</p>
      <div style={S.actions}>
        <button onClick={send} disabled={!files.length || busy} data-action="import-send"
          style={{ ...S.primary, ...(!files.length || busy ? S.disabled : null) }}>
          {busy ? "…" : t.importSend}
        </button>
        {flash && <span style={S.flash}>{flash}</span>}
      </div>
      {out && (
        <div style={{ marginTop: 14 }} data-panel="import-results">
          <p style={S.hintStrong}>
            {t.importSummary.replace("{r}", count("in_review")).replace("{d}", count("draft"))
              .replace("{x}", count("rejected"))}
          </p>
          <div style={S.list}>
            {out.map((x, i) => <ImportRow key={`${x.file}-${i}`} t={t} x={x} />)}
          </div>
        </div>
      )}
    </section>
  );
}

function ImportRow({ t, x }) {
  const tone = IMPORT_TONE[x.status] ?? MUTED;
  const problems = x.problems ?? [];
  return (
    <div style={S.reviewRow} data-import={x.key ?? x.file} data-status={x.status}>
      <div style={S.reviewMain}>
        <div style={S.rowTop}>
          <span style={S.reviewName} data-user-content>{x.title ?? x.key ?? x.file}</span>
          <span style={{ ...S.pill, color: inkOf(tone), borderColor: tone }}>
            {t.importState[x.status] ?? x.status}
          </span>
        </div>
        <div style={S.reviewMeta}>{[x.file, x.key].filter(Boolean).join(" · ")}</div>
        {x.revision && <div style={S.reviewDetail}>{t.importRevision}</div>}
        {problems.length > 0 && (
          <ul style={S.problemList}>
            {problems.slice(0, 4).map((m, k) => <li key={k}>{m}</li>)}
            {problems.length > 4 && <li>{plural(t, "importMore", problems.length - 4).replace("{n}", problems.length - 4)}</li>}
          </ul>
        )}
      </div>
      {x.draft_id && (
        <div style={S.reviewActions}>
          <a href={`#vaka-yaz/${x.draft_id}`} style={S.inlineLink}>{t.openDraft}</a>
        </div>
      )}
    </div>
  );
}

/* --------------------------------- limits --------------------------------- */

const LIMIT_FIELDS = [
  ["session_case_limit", "limitCases", 1, 20],
  ["session_minutes", "limitMinutes", 10, 240],
  ["cooldown_hours", "limitCooldown", 0, 168],
  ["weekly_case_limit", "limitWeekly", 1, 100],
];
const LIMIT_DEFAULTS = { limits_enabled: true, session_case_limit: 3, session_minutes: 45,
                         cooldown_hours: 12, weekly_case_limit: 10 };

function LimitsCard({ t, offline }) {
  const [stored, setStored] = useState(null);
  const [form, setForm] = useState({});
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = React.useCallback(async () => {
    try {
      const s = offline ? LIMIT_DEFAULTS : await admin.settings();
      const v = Object.fromEntries(Object.keys(LIMIT_DEFAULTS)
        .map((k) => [k, s[k] ?? LIMIT_DEFAULTS[k]]));
      setStored(v);
      setForm(Object.fromEntries(LIMIT_FIELDS.map(([k]) => [k, String(v[k])])));
    } catch (e) { setFlash(e.message); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  if (!stored) {
    return flash ? (
      <section style={S.card} data-panel="limits">
        <div style={S.cardHead}>{t.limitsHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }
  const toggle = async () => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true); setFlash(null);
    try { await admin.putSetting("limits_enabled", !stored.limits_enabled); await load(); setFlash(t.saved); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  const save = async () => {
    setFlash(null);
    const changes = [];
    for (const [key, label, lo, hi] of LIMIT_FIELDS) {
      const raw = String(form[key] ?? "").trim();
      const n = Number(raw);
      if (!/^\d+$/.test(raw) || n < lo || n > hi) {
        setFlash(t.limitBad.replace("{field}", t[label]).replace("{lo}", lo).replace("{hi}", hi));
        return;
      }
      if (n !== stored[key]) changes.push([key, n]);
    }
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true);
    try {
      for (const [key, n] of changes) await admin.putSetting(key, n);
      await load();
      setFlash(t.limitsSaved);
    } catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  return (
    <section style={S.card} data-panel="limits">
      <div style={S.cardHead}>{t.limitsHead}</div>
      <p style={S.note}>{t.limitsWhat}</p>
      <div style={S.toggleRow}>
        <span style={{ ...S.stateDot, background: stored.limits_enabled ? GOOD : MUTED }} />
        <span style={S.toggleText} data-limits={stored.limits_enabled ? "on" : "off"}>
          {stored.limits_enabled ? t.limitsOn : t.limitsOff}
        </span>
        <button onClick={toggle} disabled={busy} style={S.smallGhost}
          aria-pressed={stored.limits_enabled} data-action="limits-toggle">
          {stored.limits_enabled ? t.limitsTurnOff : t.limitsTurnOn}
        </button>
      </div>
      <div style={S.ruleForm}>
        {LIMIT_FIELDS.map(([key, label, lo, hi]) => (
          <label key={key} style={S.limitField}>
            <span style={S.ruleCap}>{t[label]}</span>
            <input type="number" min={lo} max={hi} step="1" inputMode="numeric"
              value={form[key] ?? ""} data-field={key}
              onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
              style={{ ...S.input, fontFamily: MONO, minWidth: 0 }} />
            <span style={S.mono}>{t.limitRange.replace("{lo}", lo).replace("{hi}", hi)}</span>
          </label>
        ))}
      </div>
      <div style={S.actions}>
        <button onClick={save} disabled={busy} data-action="limits-save"
          style={{ ...S.primary, ...(busy ? S.disabled : null) }}>{t.limitsSave}</button>
        {flash && <span style={S.flash} role="status">{flash}</span>}
      </div>
    </section>
  );
}

/* ---------------------------- visitors' campus ---------------------------- */

/* What the campus shows to someone who has not signed in, part by part. */
const VISITOR_PARTS = [
  ["public_campus", "visCampus", "visCampusWhat"],
  ["public_campus_twin", "visTwin", "visTwinWhat"],
  ["public_unit_awareness", "visUnits", "visUnitsWhat"],
  ["public_board", "visBoard", "visBoardWhat"],
];
const SAMPLE_VISITORS = {
  switches: { public_campus: true, public_campus_twin: true, public_unit_awareness: false,
              public_board: false },
  board_people: 140, board_public_people: 36,
};

function VisitorsCard({ t, offline, canWrite }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_VISITORS); return; }
    try { setData(await admin.visitors()); } catch (e) { setFlash(e.message); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);
  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="visitors">
        <div style={S.cardHead}>{t.visHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }
  const flip = async (key) => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true); setFlash(null);
    try { await admin.putSetting(key, !data.switches[key]); await load(); setFlash(t.saved); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  const page = data.switches.public_campus;
  return (
    <section style={S.card} data-panel="visitors">
      <div style={S.cardHead}>{t.visHead}</div>
      <p style={S.note}>{t.visWhat}</p>
      <div style={S.visList}>
        {VISITOR_PARTS.map(([key, name, what], i) => {
          const on = data.switches[key];
          // A part is open to visitors only while the page itself is.
          const shown = on && (i === 0 || page);
          return (
            <div key={key} style={{ ...S.visRow, ...(i > 0 && !page ? S.visRowAside : null) }}
              data-visitor-part={key} data-state={on ? "on" : "off"}>
              <span style={{ ...S.stateDot, background: shown ? GOOD : MUTED }} />
              <span style={S.visText}>
                <span style={S.visName}>{t[name]}</span>
                <span style={S.visWhatLine}>
                  {t[what].replace("{n}", data.board_public_people ?? 0)
                          .replace("{m}", data.board_people ?? 0)}
                </span>
              </span>
              <button onClick={() => flip(key)} disabled={busy || !canWrite} style={S.smallGhost}
                aria-pressed={on} data-action={`visitor-${key}`}>
                {on ? t.visTurnOff : t.visTurnOn}
              </button>
            </div>
          );
        })}
      </div>
      {!page && <p style={S.hint}>{t.visPageOff}</p>}
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

/* ------------------------------ sign-in codes ------------------------------ */

const CODE_LIMIT = { key: "code_requests_per_ip", lo: 1, hi: 1000, fallback: 5,
                     panel: "code-limit", head: "codeLimitHead", what: "codeLimitWhat",
                     field: "codeLimitField", save: "codeLimitSave" };
const FAST_LIMIT = { key: "fast_finish_percent", lo: 0, hi: 90, fallback: 20,
                     panel: "fast-limit", head: "fastLimitHead", what: "fastLimitWhat",
                     field: "fastLimitField", save: "fastLimitSave" };

function CodeLimitCard({ t, offline }) {
  return <NumberSettingCard t={t} offline={offline} setting={CODE_LIMIT} />;
}

/* One number the panel sets, with what it does said above it. */
function NumberSettingCard({ t, offline, setting }) {
  const [stored, setStored] = useState(null);
  const [value, setValue] = useState("");
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = React.useCallback(async () => {
    try {
      const s = offline ? {} : await admin.settings();
      const n = s[setting.key] ?? setting.fallback;
      setStored(n);
      setValue(String(n));
    } catch (e) { setFlash(e.message); }
  }, [offline, setting]);
  useEffect(() => { load(); }, [load]);

  if (stored === null) {
    return flash ? (
      <section style={S.card} data-panel={setting.panel}>
        <div style={S.cardHead}>{t[setting.head]}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }
  const { key, lo, hi } = setting;
  const save = async () => {
    setFlash(null);
    const raw = value.trim();
    const n = Number(raw);
    if (!/^\d+$/.test(raw) || n < lo || n > hi) {
      setFlash(t.limitBad.replace("{field}", t[setting.field]).replace("{lo}", lo).replace("{hi}", hi));
      return;
    }
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true);
    try {
      if (n !== stored) await admin.putSetting(key, n);
      await load();
      setFlash(t.saved);
    } catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  return (
    <section style={S.card} data-panel={setting.panel}>
      <div style={S.cardHead}>{t[setting.head]}</div>
      <p style={S.note}>{t[setting.what]}</p>
      <div style={S.ruleForm}>
        <label style={{ ...S.limitField, maxWidth: 260 }}>
          <span style={S.ruleCap}>{t[setting.field]}</span>
          <input type="number" min={lo} max={hi} step="1" inputMode="numeric"
            value={value} data-field={key}
            onChange={(e) => setValue(e.target.value)}
            style={{ ...S.input, fontFamily: MONO, minWidth: 0 }} />
          <span style={S.mono}>{t.limitRange.replace("{lo}", lo).replace("{hi}", hi)}</span>
        </label>
      </div>
      <div style={S.actions}>
        <button onClick={save} disabled={busy} data-action={`${setting.panel}-save`}
          style={{ ...S.primary, ...(busy ? S.disabled : null) }}>{t[setting.save]}</button>
        {flash && <span style={S.flash} role="status">{flash}</span>}
      </div>
    </section>
  );
}

/* What became of each request for a sign-in code, for the full
   administrators: the last day at a glance, then the requests, newest first,
   found by an address, a part of one or a request number. The codes
   themselves are never kept, and the addresses are read on the server. */
const SIGN_STATUSES = ["waiting", "sending", "used", "refused_on_use", "superseded", "blocked",
                       "expired", "failed", "domain", "address_limit", "ip_limit",
                       "daily_limit", "held_back"];
const SIGN_LIMIT = 100;

function signTone(status) {
  if (status === "used") return GOOD;
  if (status === "waiting" || status === "sending") return WARN;
  if (status === "failed" || status === "blocked" || status === "refused_on_use") return ACCENT;
  return MUTED;
}

function clockOf(iso, lang) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString(lang === "tr" ? "tr-TR" : "en-GB",
                              { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

/* Seconds as minutes and seconds: "3 dk 20 sn", "3 min 20 s". */
function spanOf(seconds, lang) {
  if (seconds == null || Number.isNaN(seconds)) return "—";
  const total = Math.max(0, Math.round(seconds));
  const m = Math.floor(total / 60), sec = total % 60;
  return lang === "tr" ? `${m} dk ${sec} sn` : `${m} min ${sec} s`;
}

/* The minutes and seconds from one moment to another. */
const between = (from, to) => (new Date(to).getTime() - new Date(from).getTime()) / 1000;

/* Without a server: a few requests of a morning, made-up addresses. */
function sampleSignIns(q, status) {
  const at = (min) => new Date(Date.now() - min * 60000).toISOString();
  const rows = [
    { request_id: "KR472", purpose: "login", domain: "ogr.sdu.edu.tr", requested_at: at(14),
      outcome: "code", status: "used", sent_at: at(14), resent_at: at(9), used_at: at(8),
      wrong_codes: 0, account: false, address: "ogrenci.bir@ogr.sdu.edu.tr" },
    { request_id: "MT358", purpose: "login", domain: "ogr.sdu.edu.tr", requested_at: at(22),
      outcome: "code", status: "superseded", sent_at: at(22), superseded_at: at(14),
      wrong_codes: 0, account: false, address: "ogrenci.bir@ogr.sdu.edu.tr" },
    { request_id: "AH926", purpose: "login", domain: "sdu.edu.tr", requested_at: at(31),
      outcome: "code", status: "used", sent_at: at(31), used_at: at(30), wrong_codes: 1,
      account: true, address: "ornek.akademisyen@sdu.edu.tr" },
    { request_id: "PN284", purpose: "login", domain: "ogr.sdu.edu.tr", requested_at: at(47),
      outcome: "code", status: "expired", sent_at: at(47), resent_at: at(42), wrong_codes: 0,
      account: false, address: "ogrenci.iki@ogr.sdu.edu.tr" },
    { request_id: "DU537", purpose: "login", domain: "gmail.com", requested_at: at(55),
      outcome: "domain", status: "domain", wrong_codes: 0, account: false,
      address: "ornek.kisi@gmail.com" },
  ];
  const needle = (q ?? "").trim().toLowerCase();
  const shown = rows.filter((r) => (!status || r.status === status)
    && (!needle || r.request_id.toLowerCase() === needle || r.address.includes(needle)));
  return {
    rows: shown, keep_days: 30, resend_after: 300, code_minutes: 15, demo: false,
    summary: {
      requests: 38, resent: 9, used_after_resend: 7,
      statuses: { used: 30, expired: 3, superseded: 3, waiting: 1, domain: 1 },
      domains: [
        { domain: "sdu.edu.tr", requests: 23, codes: 23, used: 21, resent: 2,
          used_after_resend: 1, median_seconds: 48 },
        { domain: "ogr.sdu.edu.tr", requests: 14, codes: 14, used: 9, resent: 7,
          used_after_resend: 6, median_seconds: 362 },
        { domain: "gmail.com", requests: 1, codes: 0, used: 0, resent: 0,
          used_after_resend: 0, median_seconds: null },
      ],
    },
  };
}

function SignInLogCard({ t, lang, offline }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const load = React.useCallback(async (q = "", st = "") => {
    if (offline) { setData(sampleSignIns(q, st)); return; }
    setBusy(true);
    try { setData(await admin.signIns({ q, status: st, limit: SIGN_LIMIT })); setFlash(null); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="sign-ins">
        <div style={S.cardHead}>{t.signHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }

  const days = data.keep_days ?? 30;
  const ttl = data.code_minutes ?? 15;
  const minutes = data.resend_after > 0 ? Math.max(1, Math.round(data.resend_after / 60)) : null;
  const sum = data.summary ?? {};
  const num = (x) => Number(x ?? 0).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB");
  const rows = data.rows ?? [];
  const searched = Boolean(query.trim() || status);

  const details = (r) => {
    const out = [];
    if (r.sent_at) out.push(fillIn(t.signSentAt, { t: clockOf(r.sent_at, lang) }));
    if (r.resent_at) out.push(fillIn(t.signResentAt, { t: clockOf(r.resent_at, lang) }));
    if (r.resend_failure) {
      out.push(fillIn(t.signNotResent, { why: t.signWhy[r.resend_failure] ?? r.resend_failure }));
    }
    if (r.superseded_at) out.push(fillIn(t.signSupersededAt, { t: clockOf(r.superseded_at, lang) }));
    if (r.used_at) {
      out.push(`${fillIn(t.signUsedAt, { t: clockOf(r.used_at, lang) })}`
               + ` (${spanOf(between(r.requested_at, r.used_at), lang)})`);
    }
    if (r.refused) out.push(t.signRefused[r.refused] ?? r.refused);
    if (r.wrong_codes > 0) out.push(fillIn(t.signWrong, { n: r.wrong_codes }));
    if (r.failure) out.push(fillIn(t.signFailure, { why: r.failure }));
    return out;
  };

  return (
    <section style={S.card} data-panel="sign-ins">
      <div style={S.cardHead}>{t.signHead}</div>
      <p style={S.note}>{fillIn(t.signWhat, { days })}</p>
      <p style={S.hint} data-sign-resend={minutes ?? 0}>
        {minutes ? fillIn(t.signResendNote, { m: minutes, ttl }) : fillIn(t.signResendOff, { ttl })}
      </p>
      {data.demo && <p style={S.hint} data-sign-demo>{t.signDemo}</p>}

      <div data-sign-summary style={{ marginTop: 12 }}>
        <div style={S.ruleCap}>{t.signDay}</div>
        <p style={S.hint}>
          {fillIn(t.signDayLine, { n: num(sum.requests), used: num(sum.statuses?.used),
                                   resent: num(sum.resent), after: num(sum.used_after_resend) })}
        </p>
        {sum.domains?.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={{ ...S.th, textAlign: "left" }}>{t.signDomain}</th>
                  <th style={S.th}>{t.signRequests}</th>
                  <th style={S.th}>{t.signCodes}</th>
                  <th style={S.th}>{t.signUsedCol}</th>
                  <th style={S.th}>{t.signResentCol}</th>
                  <th style={S.th}>{t.signAfterCol}</th>
                  <th style={S.th}>{t.signMedianCol}</th>
                </tr>
              </thead>
              <tbody>
                {sum.domains.map((d) => (
                  <tr key={d.domain} data-sign-domain={d.domain}>
                    <td style={{ ...S.td, fontFamily: MONO, fontSize: 12.5 }}>{d.domain}</td>
                    <td style={S.tdNum}>{num(d.requests)}</td>
                    <td style={S.tdNum}>{num(d.codes)}</td>
                    <td style={S.tdNum}>{num(d.used)}</td>
                    <td style={S.tdNum}>{num(d.resent)}</td>
                    <td style={S.tdNum}>{num(d.used_after_resend)}</td>
                    <td style={S.tdNum}>{spanOf(d.median_seconds, lang)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form style={S.ruleForm} data-form="sign-search"
        onSubmit={(e) => { e.preventDefault(); load(query.trim(), status); }}>
        <label style={{ ...S.limitField, flex: "2 1 260px" }}>
          <span style={S.ruleCap}>{t.signSearch}</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} data-field="sign-q"
            autoComplete="off" spellCheck={false} style={{ ...S.input, fontFamily: MONO }} />
        </label>
        <label style={S.limitField}>
          <span style={S.ruleCap}>{t.signFilter}</span>
          <select value={status} data-field="sign-status" style={S.input}
            onChange={(e) => { setStatus(e.target.value); load(query.trim(), e.target.value); }}>
            <option value="">{t.signAll}</option>
            {SIGN_STATUSES.map((k) => <option key={k} value={k}>{t.signStatus[k]}</option>)}
          </select>
        </label>
        <div style={{ ...S.actions, marginTop: 0, alignSelf: "flex-end" }}>
          <button type="submit" disabled={busy} data-action="sign-search"
            style={{ ...S.primary, ...(busy ? S.disabled : null) }}>
            {searched ? t.signFind : t.signRefresh}</button>
        </div>
      </form>

      {rows.length === 0 ? (
        <p style={{ ...S.hint, marginTop: 12 }} data-sign-empty>
          {searched ? t.signEmpty : fillIn(t.signNone, { days })}
        </p>
      ) : (
        <div style={{ ...S.list, marginTop: 12 }}>
          {rows.map((r) => {
            const tone = signTone(r.status);
            const more = details(r);
            return (
              <div key={r.request_id} style={S.staffRow} data-sign={r.request_id}
                data-sign-status={r.status}>
                <div style={S.staffTop}>
                  <div style={S.staffWho}>
                    <span style={{ ...S.reviewName, fontFamily: MONO, letterSpacing: ".04em" }}
                      data-request>{r.request_id}</span>
                    <span style={S.mono}> {stamp(lang, r.requested_at, true)}</span>
                    <div style={S.email} data-user-content data-email>{r.address ?? r.domain}</div>
                  </div>
                  <div style={S.chips}>
                    <span style={{ ...S.pill, color: inkOf(tone), borderColor: tone }}
                      data-status={r.status}>{t.signStatus[r.status] ?? r.status}</span>
                    <span style={{ ...S.pill, color: TEXT, borderColor: LINE }}
                      data-purpose={r.purpose}>{t.signPurpose[r.purpose] ?? r.purpose}</span>
                    <span style={S.mono}>{r.account ? t.signAccount : t.signNoAccount}</span>
                  </div>
                </div>
                {more.length > 0 && <div style={S.mono} data-sign-detail>{more.join(" · ")}</div>}
              </div>
            );
          })}
        </div>
      )}
      {rows.length >= SIGN_LIMIT && <p style={S.hint}>{fillIn(t.signMore, { n: SIGN_LIMIT })}</p>}
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

/* Every opening of a page over the last year, for the full administrators to
   look into misuse: when, the address and its country, the page and the
   browser. Nothing in it names a person. The country is found on the server,
   from DB-IP's database, whose licence asks for the credit at the foot. */
const VISIT_LIMIT = 100;

/* The browser and the system from the name a browser gives itself, in two
   words; the whole name stays in the cell's tooltip. */
function agentShort(ua) {
  if (!ua) return "—";
  const browser = /Edg\//.test(ua) ? "Edge" : /OPR\/|Opera/.test(ua) ? "Opera"
    : /Firefox\//.test(ua) ? "Firefox" : /Chrome\//.test(ua) ? "Chrome"
      : /Safari\//.test(ua) ? "Safari" : /bot|crawl|spider/i.test(ua) ? "Bot" : null;
  const system = /Windows/.test(ua) ? "Windows" : /Android/.test(ua) ? "Android"
    : /iPhone|iPad|iPod/.test(ua) ? "iOS" : /Mac OS X/.test(ua) ? "macOS"
      : /Linux/.test(ua) ? "Linux" : null;
  return [browser, system].filter(Boolean).join(" · ") || ua.slice(0, 40);
}

function countryName(code, lang) {
  if (!code) return null;
  try {
    return new Intl.DisplayNames([lang === "tr" ? "tr-TR" : "en-GB"], { type: "region" }).of(code);
  } catch { return code; }
}

/* Without a server: a morning of made-up visits, from the address blocks kept
   for examples. */
function sampleVisits(q) {
  const at = (min) => new Date(Date.now() - min * 60000).toISOString();
  const CHROME = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko)"
    + " Chrome/131.0.0.0 Safari/537.36";
  const PHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15"
    + " (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";
  const all = [
    { at: at(2), ip: "192.0.2.41", country: "TR", page: "ana-sayfa", agent: CHROME },
    { at: at(5), ip: "198.51.100.7", country: "TR", page: "kampus", agent: PHONE },
    { at: at(9), ip: "203.0.113.200", country: "DE", page: "ana-sayfa", agent: CHROME },
    { at: at(14), ip: "192.0.2.41", country: "TR", page: "hakkinda", agent: CHROME },
    { at: at(31), ip: "2001:db8::51", country: "NL", page: "demo", agent: PHONE },
  ];
  const needle = (q || "").trim().toLowerCase();
  const rows = all.filter((r) => !needle || (needle.length === 2 && /^[a-z]{2}$/.test(needle)
    ? r.country?.toLowerCase() === needle
    : r.ip.startsWith(needle) || r.page.startsWith(needle)));
  const day = (n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  return {
    rows, keep_days: 365, geo: "2026-06-01", demo: false,
    credit: { text: "IP Geolocation by DB-IP", href: "https://db-ip.com" },
    summary: { today: 4, total: 1286, visits_today: 5, addresses_today: 4, first_day: day(40),
               days: [{ day: day(0), visitors: 4, visits: 5 }, { day: day(1), visitors: 38, visits: 61 },
                      { day: day(2), visitors: 41, visits: 70 }],
               countries: [{ country: "TR", addresses: 52 }, { country: "DE", addresses: 2 },
                           { country: "NL", addresses: 1 }, { country: null, addresses: 1 }] },
  };
}

function VisitLogCard({ t, lang, offline }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");

  const load = React.useCallback(async (q = "") => {
    if (offline) { setData(sampleVisits(q)); return; }
    setBusy(true);
    try { setData(await admin.visits({ q, limit: VISIT_LIMIT })); setFlash(null); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="visits">
        <div style={S.cardHead}>{t.visitHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }

  const num = (x) => Number(x ?? 0).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB");
  const days = data.keep_days ?? 365;
  const sum = data.summary;
  const rows = data.rows ?? [];
  const searched = Boolean(query.trim());
  const dayOf = (iso, long = false) => new Date(`${iso}T12:00:00`).toLocaleDateString(
    lang === "tr" ? "tr-TR" : "en-GB",
    long ? { day: "numeric", month: "long", year: "numeric" }
      : { day: "numeric", month: "short", weekday: "short" });

  return (
    <section style={S.card} data-panel="visits">
      <div style={S.cardHead}>{t.visitHead}</div>
      <p style={S.note}>{fillIn(t.visitWhat, { days })}</p>
      {data.demo && <p style={S.hint} data-visit-demo>{t.visitDemo}</p>}

      {sum && (
        <div data-visit-summary style={{ marginTop: 12 }}>
          <div style={S.ruleCap}>{t.visitToday}</div>
          <p style={S.hint} data-visit-today>
            {fillIn(t.visitTodayLine, { today: num(sum.today), opens: num(sum.visits_today),
                                        addresses: num(sum.addresses_today) })}
            {sum.first_day && <> {fillIn(t.visitSince, { date: dayOf(sum.first_day, true),
                                                         total: num(sum.total) })}</>}
          </p>
          <p style={S.hint}>{t.visitCounted}</p>
          {sum.countries?.length > 0 && (
            <>
              <div style={{ ...S.ruleCap, marginTop: 10 }}>{t.visitCountries}</div>
              <div style={S.chips} data-visit-countries>
                {sum.countries.map((c) => (
                  <span key={c.country ?? "none"}
                    style={{ ...S.pill, fontFamily: "inherit", fontSize: 12, color: TEXT, borderColor: LINE }}
                    data-country={c.country ?? ""}>
                    {(countryName(c.country, lang) ?? t.visitNoCountry)} · {num(c.addresses)}
                  </span>
                ))}
              </div>
            </>
          )}
          {sum.days?.length > 0 && (
            <div style={{ overflowX: "auto", marginTop: 10 }}>
              <div style={S.ruleCap}>{t.visitDays}</div>
              <table style={{ ...S.table, maxWidth: 460 }}>
                <thead>
                  <tr>
                    <th style={{ ...S.th, textAlign: "left" }}>{t.visitDay}</th>
                    <th style={{ ...S.th, textAlign: "right" }}>{t.visitVisitors}</th>
                    <th style={{ ...S.th, textAlign: "right" }}>{t.visitOpens}</th>
                  </tr>
                </thead>
                <tbody>
                  {sum.days.map((d) => (
                    <tr key={d.day} data-visit-day={d.day}>
                      <td style={S.td}>{dayOf(d.day)}</td>
                      <td style={S.tdNum}>{num(d.visitors)}</td>
                      <td style={S.tdNum}>{num(d.visits)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <form style={S.ruleForm} data-form="visit-search"
        onSubmit={(e) => { e.preventDefault(); load(query.trim()); }}>
        <label style={{ ...S.limitField, flex: "2 1 260px" }}>
          <span style={S.ruleCap}>{t.visitSearch}</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} data-field="visit-q"
            autoComplete="off" spellCheck={false} style={{ ...S.input, fontFamily: MONO }} />
        </label>
        <div style={{ ...S.actions, marginTop: 0, alignSelf: "flex-end" }}>
          <button type="submit" disabled={busy} data-action="visit-search"
            style={{ ...S.primary, ...(busy ? S.disabled : null) }}>
            {searched ? t.visitFind : t.visitRefresh}</button>
        </div>
      </form>

      {rows.length === 0 ? (
        <p style={{ ...S.hint, marginTop: 12 }} data-visit-empty>
          {searched ? t.visitEmpty : t.visitNone}
        </p>
      ) : (
        <div style={{ overflowX: "auto", marginTop: 12 }}>
          <table style={S.table} data-visit-rows>
            <thead>
              <tr>
                {["at", "ip", "country", "page", "agent"].map((k) => (
                  <th key={k} style={{ ...S.th, textAlign: "left" }}>{t.visitCols[k]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={`${r.at}-${r.ip}-${i}`} data-visit={r.ip}>
                  <td style={{ ...S.td, whiteSpace: "nowrap" }}>{stamp(lang, r.at, true)}</td>
                  <td style={{ ...S.td, fontFamily: MONO, fontSize: 12.5 }} data-user-content>{r.ip}</td>
                  <td style={{ ...S.td, whiteSpace: "nowrap" }} data-visit-country={r.country ?? ""}>
                    {r.country ? `${countryName(r.country, lang)} (${r.country})` : "—"}
                  </td>
                  <td style={{ ...S.td, fontFamily: MONO, fontSize: 12.5 }}>{r.page}</td>
                  <td style={S.td} title={r.agent}>{agentShort(r.agent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length >= VISIT_LIMIT && <p style={S.hint}>{fillIn(t.visitMore, { n: VISIT_LIMIT })}</p>}
      {!data.demo && (
        <p style={{ ...S.hint, marginTop: 10 }} data-visit-geo>
          {data.geo ? fillIn(t.visitGeo, { date: stamp(lang, data.geo) }) : t.visitGeoNone}{" "}
          {data.credit && (
            <a href={data.credit.href} target="_blank" rel="noopener noreferrer"
              data-visit-credit>{data.credit.text}</a>
          )}
        </p>
      )}
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

/* Who answered which case over the last thirty days, for the full
   administrators, with how far the campus rose has opened above it. Points,
   times taken and answers are not in it. */
const SOLVE_STATUSES = ["finished", "in_progress", "voided", "test"];
const SOLVE_LIMIT = 100;

function solveTone(r) {
  if (r.test) return MUTED;
  if (r.status === "finished") return GOOD;
  if (r.status === "in_progress") return WARN;
  return ACCENT;
}

/* Without a server: a morning of made-up people and made-up cases. */
function sampleSolves(q, status, lang) {
  const at = (min) => new Date(Date.now() - min * 60000).toISOString();
  const pick = (x) => x[lang === "en" ? "en" : "tr"];
  const UNIT = {
    eng: { tr: "Mühendislik ve Doğa Bilimleri Fakültesi",
           en: "Faculty of Engineering and Natural Sciences" },
    med: { tr: "Tıp Fakültesi", en: "Faculty of Medicine" },
    econ: { tr: "İktisadi ve İdari Bilimler Fakültesi",
            en: "Faculty of Economics and Administrative Sciences" },
    aiarc: { tr: "Yapay Zeka Uygulama ve Araştırma Merkezi",
             en: "Artificial Intelligence Application and Research Center" },
    law: { tr: "Hukuk Fakültesi", en: "Faculty of Law" },
  };
  const CASE = {
    "ornek-toplanti-notlari": { tr: "Toplantı Notlarının Özeti", en: "Summary of the Meeting Notes" },
    "ornek-sesli-mesaj": { tr: "Sesli Mesajdaki Talimat", en: "The Instruction in the Voice Message" },
    "ornek-proje-raporu": { tr: "Proje Raporundaki Tablo", en: "The Table in the Project Report" },
    "ornek-destek-sayfasi": { tr: "Sahte Destek Sayfası", en: "The Fake Support Page" },
    "ornek-sinav-dosyasi": { tr: "Paylaşılan Sınav Dosyası", en: "The Shared Exam File" },
  };
  const rows = [
    { id: 6, status: "finished", at: at(6), started_at: at(19), finished_at: at(6),
      locale: "tr", case_key: "ornek-toplanti-notlari", test: false,
      name: "Ece Demir", username: "ece.d", address: "ogrenci.bir@ogr.sdu.edu.tr",
      unit: "eng", role: "student", steps: 3, flagged: false },
    { id: 5, status: "in_progress", at: at(12), started_at: at(12), finished_at: null,
      locale: "tr", case_key: "ornek-sesli-mesaj", test: false, name: "Deniz Yılmaz",
      username: "deniz.y", address: "ornek.akademisyen@sdu.edu.tr", unit: "med",
      role: "academic", steps: 2, flagged: false },
    { id: 4, status: "finished", at: at(25), started_at: at(31), finished_at: at(25),
      locale: "en", case_key: "ornek-proje-raporu", test: false, name: null,
      username: "mert.k", address: "ogrenci.iki@ogr.sdu.edu.tr", unit: "econ",
      role: "student", steps: 3, flagged: true },
    { id: 3, status: "finished", at: at(40), started_at: at(52), finished_at: at(40),
      locale: "tr", case_key: "ornek-destek-sayfasi", test: true, name: "Ayşe Arslan",
      username: "ayse.a", address: "ornek.personel@sdu.edu.tr", unit: "aiarc",
      role: "admin_staff", steps: 3, flagged: false },
    { id: 2, status: "voided", at: at(95), started_at: at(97), finished_at: at(95),
      voided_at: at(30), locale: "tr", case_key: "ornek-sinav-dosyasi", test: false,
      name: "Can Öztürk", username: "can.o", address: "ogrenci.uc@ogr.sdu.edu.tr",
      unit: "law", role: "student", steps: 0, flagged: false },
  ].map((r) => ({ ...r, unit: pick(UNIT[r.unit]), title: pick(CASE[r.case_key]),
                   title_lang: lang === "en" ? "en" : "tr" }));
  const needle = (q ?? "").trim().toLocaleLowerCase("tr");
  const shown = rows.filter((r) => (!status || (status === "test" ? r.test
                                                 : !r.test && r.status === status))
    && (!needle || [r.name, r.username, r.address, r.title, r.case_key]
      .some((x) => (x ?? "").toLocaleLowerCase("tr").includes(needle))));
  const area = (dimension, people, open, waiting) => ({
    dimension, people, missing: Math.max(0, 10 - people), open_cases: open,
    scheduled_cases: waiting });
  const top = (key, finished) => ({ case_key: key, title: pick(CASE[key]),
                                     title_lang: lang === "en" ? "en" : "tr", finished });
  return {
    rows: shown, days: 30,
    summary: { day: 41, day_people: 23, week: 318, week_people: 96, in_progress: 17,
               top: [top("ornek-toplanti-notlari", 64), top("ornek-proje-raporu", 51),
                     top("ornek-destek-sayfasi", 38)] },
    rose: { threshold: 10, open: 5,
            areas: [area("prompt_design", 64, 4, 0), area("verification", 88, 6, 1),
                    area("integrity", 41, 3, 0), area("privacy", 37, 3, 1),
                    area("manipulation", 22, 2, 0), area("op_security", 6, 1, 1),
                    area("boundaries", 3, 0, 2)] },
  };
}

function SolveLogCard({ t, lang, offline }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");

  const load = React.useCallback(async (q = "", st = "") => {
    if (offline) { setData(sampleSolves(q, st, lang)); return; }
    setBusy(true);
    try { setData(await admin.solves({ q, status: st, limit: SOLVE_LIMIT })); setFlash(null); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  }, [offline, lang]);
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="solves">
        <div style={S.cardHead}>{t.solveHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }

  const days = data.days ?? 30;
  const num = (x) => Number(x ?? 0).toLocaleString(lang === "tr" ? "tr-TR" : "en-GB");
  const who = (n) => (lang === "tr" ? `${num(n)} kişi` : `${num(n)} ${n === 1 ? "person" : "people"}`);
  const sum = data.summary ?? {};
  const rose = data.rose ?? { threshold: 10, open: 0, areas: [] };
  // Closed petals first, the one furthest from opening at the top.
  const petals = [...(rose.areas ?? [])].sort((a, b) => b.missing - a.missing);
  const rows = data.rows ?? [];
  const searched = Boolean(query.trim() || status);

  const details = (r) => {
    const out = [];
    if (r.started_at && r.status !== "finished") {
      out.push(fillIn(t.solveStarted, { t: stamp(lang, r.started_at, true) }));
    }
    if (r.status === "in_progress") out.push(fillIn(t.solveSteps, { n: r.steps }));
    if (r.voided_at) out.push(fillIn(t.solveVoidedAt, { t: stamp(lang, r.voided_at, true) }));
    if (r.flagged) out.push(t.solveFlagged);
    return out;
  };

  return (
    <section style={S.card} data-panel="solves">
      <div style={S.cardHead}>{t.solveHead}</div>
      <p style={S.note}>{fillIn(t.solveWhat, { days })}</p>

      <div data-solve-rose style={{ marginTop: 12 }}>
        <div style={S.ruleCap}>{t.solveRose}</div>
        <p style={S.hint}>
          {rose.open >= petals.length && petals.length > 0
            ? fillIn(t.solveRoseAll, { n: rose.threshold })
            : fillIn(t.solveRoseLine, { open: rose.open, n: rose.threshold })}
        </p>
        <div style={S.list}>
          {petals.map((a) => {
            const open = a.missing === 0;
            const share = Math.min(1, a.people / Math.max(1, rose.threshold));
            return (
              <div key={a.dimension} style={S.petalRow}
                data-petal={a.dimension} data-petal-open={open ? "yes" : "no"}>
                <span style={S.partName}>
                  <span style={S.rowGlyph}><Icon name={a.dimension} size={16} /></span>
                  {t.dims[a.dimension] ?? a.dimension}
                </span>
                <span style={S.barTrack}>
                  <span style={{ ...S.barFill, width: `${Math.max(4, share * 100)}%`,
                                 background: open ? GOOD : share >= 0.5 ? WARN : ACCENT }} />
                </span>
                <span style={S.petalWord} data-petal-line>
                  {open ? fillIn(t.solvePetalOpen, { who: who(a.people) })
                    : fillIn(t.solvePetalShut, { who: who(a.people), more: who(a.missing) })}
                  {!open && (
                    <span style={S.petalCases} data-petal-cases>
                      {fillIn(t.solvePetalCases, { n: num(a.open_cases) })}
                      {a.scheduled_cases > 0
                        ? ` · ${fillIn(t.solvePetalWaiting, { n: num(a.scheduled_cases) })}` : ""}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      <div data-solve-summary style={{ marginTop: 14 }}>
        <div style={S.ruleCap}>{t.solveDay}</div>
        <p style={S.hint}>
          {fillIn(t.solveDayLine, { day: num(sum.day), dp: who(sum.day_people ?? 0),
                                    week: num(sum.week), wp: who(sum.week_people ?? 0),
                                    open: num(sum.in_progress) })}
        </p>
        {sum.top?.length > 0 && (
          <div style={{ overflowX: "auto" }}>
            <table style={S.table}>
              <thead>
                <tr>
                  <th style={{ ...S.th, textAlign: "left" }}>{t.solveTop}</th>
                  <th style={S.th}>{t.solveTopDone}</th>
                </tr>
              </thead>
              <tbody>
                {sum.top.map((c) => (
                  <tr key={c.case_key} data-solve-top={c.case_key}>
                    <td style={S.td} lang={c.title_lang}>{c.title}</td>
                    <td style={S.tdNum}>{num(c.finished)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form style={S.ruleForm} data-form="solve-search"
        onSubmit={(e) => { e.preventDefault(); load(query.trim(), status); }}>
        <label style={{ ...S.limitField, flex: "2 1 260px" }}>
          <span style={S.ruleCap}>{t.solveSearch}</span>
          <input value={query} onChange={(e) => setQuery(e.target.value)} data-field="solve-q"
            autoComplete="off" spellCheck={false} style={S.input} />
        </label>
        <label style={S.limitField}>
          <span style={S.ruleCap}>{t.solveFilter}</span>
          <select value={status} data-field="solve-status" style={S.input}
            onChange={(e) => { setStatus(e.target.value); load(query.trim(), e.target.value); }}>
            <option value="">{t.signAll}</option>
            {SOLVE_STATUSES.map((k) => <option key={k} value={k}>{t.solveStatus[k]}</option>)}
          </select>
        </label>
        <div style={{ ...S.actions, marginTop: 0, alignSelf: "flex-end" }}>
          <button type="submit" disabled={busy} data-action="solve-search"
            style={{ ...S.primary, ...(busy ? S.disabled : null) }}>
            {searched ? t.signFind : t.signRefresh}</button>
        </div>
      </form>

      {rows.length === 0 ? (
        <p style={{ ...S.hint, marginTop: 12 }} data-solve-empty>
          {searched ? t.solveEmpty : fillIn(t.solveNone, { days })}
        </p>
      ) : (
        <div style={{ ...S.list, marginTop: 12 }}>
          {rows.map((r) => {
            const tone = solveTone(r);
            const more = details(r);
            const kind = r.test ? "test" : r.status;
            return (
              <div key={r.id} style={S.staffRow} data-solve={r.id} data-solve-status={kind}>
                <div style={S.staffTop}>
                  <div style={S.staffWho}>
                    <span style={S.reviewName} data-user-content data-solve-who>
                      {r.name || (r.username ? `@${r.username}` : t.solveNoName)}
                    </span>
                    <span style={S.mono}> {stamp(lang, r.at, true)}</span>
                    <div style={S.mono} data-user-content>
                      {[r.name && r.username ? `@${r.username}` : null, r.unit,
                        t.solveRole[r.role] ?? r.role].filter(Boolean).join(" · ")}
                    </div>
                    {r.address && <div style={S.email} data-user-content data-email>{r.address}</div>}
                  </div>
                  <div style={S.chips}>
                    <span style={{ ...S.pill, color: inkOf(tone), borderColor: tone }}
                      data-status={kind}>{t.solveStatus[kind] ?? kind}</span>
                    <span style={{ ...S.pill, color: TEXT, borderColor: LINE }}
                      data-locale={r.locale}>{(r.locale ?? "").toUpperCase()}</span>
                  </div>
                </div>
                <div style={S.solveCase} lang={r.title_lang} data-solve-case={r.case_key}>{r.title}</div>
                {more.length > 0 && <div style={S.mono} data-solve-detail>{more.join(" · ")}</div>}
              </div>
            );
          })}
        </div>
      )}
      {rows.length >= SOLVE_LIMIT && <p style={S.hint}>{fillIn(t.solveMore, { n: SOLVE_LIMIT })}</p>}
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

/* ----------------------------- the twin's loop ----------------------------- */

function Interventions({ t, lang, offline }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_LOOP); return; }
    try { setData(await admin.interventions()); } catch (e) { setFlash(e.message); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);
  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="interventions">
        <div style={S.cardHead}>{t.loopHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }
  const dim = (d) => t.dims[d] ?? d;
  const pct = (x) => Math.round(x * 100);
  const text = (c) => {
    switch (c.kind) {
      case "weakest":
        return t.loopWeakest.replace("{dim}", dim(c.dimension)).replace("{p}", pct(c.chance));
      case "overconfident":
        return t.loopOverconfident.replace("{dim}", dim(c.dimension))
          .replace("{c}", pct(c.confidence)).replace("{s}", pct(c.hit_rate));
      case "review_wave":
        return t.loopReviewWave.replace("{dim}", dim(c.dimension)).replace("{n}", c.people);
      case "few_cases":
        return t.loopFewCases.replace("{dim}", dim(c.dimension)).replace("{n}", c.cases);
      default:
        return null;
    }
  };
  const focus = async (dimension) => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true); setFlash(null);
    try {
      await admin.setFocus(dimension, 7);
      await load();
      setFlash(dimension ? t.focusSet : t.focusCleared);
    } catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  const focusable = (c) => c.kind === "weakest" || c.kind === "overconfident";
  const cards = data.cards.filter((c) => text(c));
  return (
    <section style={S.card} data-panel="interventions">
      <div style={S.cardHead}>{t.loopHead}</div>
      <p style={S.hint}>{t.loopWhat.replace("{k}", data.threshold)}</p>
      {data.focus && (
        <div style={S.focusBox} data-focus={data.focus.dimension}>
          <span style={S.rowGlyph}><Icon name={data.focus.dimension} size={16} /></span>
          <span style={{ flex: 1, minWidth: 200 }}>
            {t.focusNow.replace("{dim}", dim(data.focus.dimension))
              .replace("{until}", day(data.focus.until, lang))}
          </span>
          <button onClick={() => focus(null)} disabled={busy} style={S.smallGhost}
            data-action="focus-clear">{t.focusClear}</button>
        </div>
      )}
      {cards.length === 0 && <p style={S.hint}>{t.loopNone}</p>}
      <div style={S.list}>
        {cards.map((c, i) => (
          <div key={`${c.kind}-${c.dimension}-${i}`} style={S.loopRow}
            data-card={c.kind} data-dimension={c.dimension}>
            <span style={S.rowGlyph}><Icon name={c.dimension} size={18} /></span>
            <span style={S.loopText}>{text(c)}</span>
            {focusable(c) && data.focus?.dimension !== c.dimension && (
              <button onClick={() => focus(c.dimension)} disabled={busy} style={S.smallGhost}
                data-action="focus">{t.focusThis}</button>
            )}
          </div>
        ))}
      </div>
      {flash && <p style={S.flash} role="status">{flash}</p>}
    </section>
  );
}

function HintExperiment({ t, lang, offline }) {
  const [data, setData] = useState(null);
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = React.useCallback(async () => {
    if (offline) { setData(SAMPLE_HINT); return; }
    try { setData(await admin.hintExperiment()); } catch (e) { setFlash(e.message); }
  }, [offline]);
  useEffect(() => { load(); }, [load]);
  if (!data) {
    return flash ? (
      <section style={S.card} data-panel="hint-experiment">
        <div style={S.cardHead}>{t.hintHead}</div>
        <p style={S.hint}>{flash}</p>
      </section>
    ) : null;
  }
  const flip = async () => {
    if (offline) { setFlash(t.notSaved); return; }
    setBusy(true); setFlash(null);
    try { await admin.putSetting("hint_experiment", !data.running); await load(); setFlash(t.saved); }
    catch (e) { setFlash(e.message); }
    finally { setBusy(false); }
  };
  const num = (x) => signed(x, lang);
  const arms = ["hint", "control", "open"].filter((a) => data.arms?.[a]);
  const d = data.difference;
  return (
    <section style={S.card} data-panel="hint-experiment">
      <div style={S.cardHead}>{t.hintHead}</div>
      <p style={S.hint}>{t.hintWhat}</p>
      {arms.length === 0 ? <p style={S.hint}>{t.hintNone}</p> : (
        <div style={{ overflowX: "auto" }}>
          <table style={S.table}>
            <thead>
              <tr>
                {[t.hintGroup, t.hintPeople, t.hintSteps, t.hintGain, t.hintHit].map((h, i) => (
                  <th key={h} style={{ ...S.th, textAlign: i ? "right" : "left" }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {arms.map((a) => {
                const x = data.arms[a];
                return (
                  <tr key={a} data-arm={a}>
                    <td style={S.td}>{t.hintArm[a]}</td>
                    <td style={S.tdNum}>{x.people}</td>
                    <td style={S.tdNum}>{x.steps}</td>
                    <td style={S.tdNum}>{num(x.gain)}</td>
                    <td style={S.tdNum}>{pctText(x.hit_rate, lang)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p style={S.hintStrong} data-hint-result>
        {d ? t.hintDiff.replace("{d}", num(d.value)).replace("{lo}", num(d.low))
               .replace("{hi}", num(d.high))
           : t.hintWait.replace("{n}", data.min_people).replace("{p}", data.pairs ?? 0)}
      </p>
      <p style={S.note}>{t.hintEthics}</p>
      <div style={S.actions}>
        <button onClick={flip} disabled={busy} data-action="hint-toggle" aria-pressed={data.running}
          style={{ ...S.ghost, ...(busy ? S.disabled : null) }}>
          {data.running ? t.hintStop : t.hintStart}
        </button>
        <span style={S.hint}>{data.running ? t.hintRunning : t.hintStopped}</span>
        {flash && <span style={S.flash}>{flash}</span>}
      </div>
    </section>
  );
}

/* --------------------------------- styles --------------------------------- */

const CSS = `${THEME_CSS}
* { box-sizing: border-box; }
button, select { font-family: inherit; }
button:focus-visible, select:focus-visible, input:focus-visible, a:focus-visible {
  outline: 2px solid ${ACCENT}; outline-offset: 2px;
}
label[data-file]:focus-within { outline: 2px solid ${ACCENT}; outline-offset: 2px; }
/* Every tab in view on a wide screen; on a phone the row scrolls instead. */
.adm-tabs { flex-wrap: wrap; }
@media (max-width: 760px) { .adm-tabs { flex-wrap: nowrap; overflow-x: auto; } }
`;

const S = {
  brandBar: { display: "flex", alignItems: "center", gap: 14,
              padding: "12px 0 14px", marginBottom: 4,
              borderBottom: `1px solid ${LINE}` },
  brandWide: { height: 30, width: "auto", flexShrink: 0 },
  brandText: { flex: 1, minWidth: 0 },
  brandTitle: { fontSize: 16, fontWeight: 700, letterSpacing: "-.01em",
                color: TEXT, lineHeight: 1.2 },
  brandSub: { fontSize: 11.5, color: MUTED, lineHeight: 1.35, marginTop: 1 },
  brandSeal: { height: 30, width: "auto", flexShrink: 0 },
  root: { background: PAPER, color: TEXT, fontFamily: DISPLAY,
          padding: "0 18px 32px", maxWidth: 1180, margin: "0 auto" },
  header: { display: "flex", alignItems: "center", justifyContent: "space-between",
            gap: 12, padding: "20px 2px 12px" },
  eyebrow: { fontFamily: MONO, fontSize: 10, letterSpacing: ".16em", color: MUTED },
  h1: { margin: "4px 0 0", fontSize: 26, fontWeight: 700, letterSpacing: "-.02em" },
  seg: { display: "flex", border: `1px solid ${LINE}`, borderRadius: 8,
         overflow: "hidden", background: CARD },
  segBtn: { padding: "8px 12px", minHeight: 38, background: "none", border: "none",
            color: MUTED, fontFamily: MONO, fontSize: 12, cursor: "pointer" },
  segOn: { background: "var(--fill)", color: TEXT },

  tabs: { display: "flex", gap: "0 4px", borderBottom: `1px solid ${LINE}`, marginBottom: 14,
          scrollbarWidth: "thin" },
  tab: { display: "flex", alignItems: "center", gap: 7, padding: "11px 16px", minHeight: 44,
         background: "none", border: "none", borderBottom: "2px solid transparent",
         // The longhand is repeated so that leaving the "on" style resets it:
         // React removes a longhand without re-applying the shorthand.
         borderBottomColor: "transparent", whiteSpace: "nowrap", flexShrink: 0,
         color: MUTED, fontSize: 14.5, cursor: "pointer" },
  tabOn: { color: TEXT, borderBottomColor: ACCENT, fontWeight: 600 },
  badge: { background: ACCENT, color: "var(--on-accent)", fontFamily: MONO, fontSize: 10.5,
           borderRadius: 99, padding: "2px 7px" },

  main: { display: "block" },
  split: { display: "grid", gap: 12, alignItems: "start" },
  card: { background: CARD, border: `1px solid ${LINE}`, borderRadius: 12, padding: 16 },
  cardHead: { fontSize: 15, fontWeight: 700, letterSpacing: "-.01em", marginBottom: 10 },
  blockLabel: { fontFamily: MONO, fontSize: 10.5, letterSpacing: ".1em",
                textTransform: "uppercase", color: MUTED, margin: "16px 0 8px" },
  list: { display: "flex", flexDirection: "column", gap: 6 },
  mono: { fontFamily: MONO, fontSize: 12, color: MUTED },
  hint: { fontSize: 13, color: MUTED, margin: "4px 0" },
  note: { fontSize: 12.5, lineHeight: 1.5, color: MUTED, background: "var(--soft)",
          border: `1px solid ${LINE}`, borderRadius: 8, padding: "9px 11px", margin: "8px 0" },

  caseRow: { display: "grid", gap: 3, textAlign: "left", padding: "10px 11px",
             background: "transparent", border: `1px solid transparent`, borderRadius: 9,
             borderColor: "transparent", cursor: "pointer", color: TEXT },
  caseOn: { background: "rgba(192,0,0,.06)", borderColor: ACCENT },
  rowTop: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 },
  caseTitleRow: { display: "flex", alignItems: "center", gap: 7, minWidth: 0 },
  caseTitle: { fontSize: 14, fontWeight: 600 },
  caseMeta: { fontFamily: MONO, fontSize: 10.5, color: MUTED },
  langChip: { display: "inline-block", fontSize: 9.5, fontWeight: 700, letterSpacing: ".04em",
              border: `1px solid ${LINE}`, borderRadius: 3, padding: "0 4px", marginRight: 5,
              lineHeight: "14px" },
  pill: { fontFamily: MONO, fontSize: 10, border: "1px solid", borderRadius: 99,
          padding: "1px 8px", whiteSpace: "nowrap" },
  warnBox: { marginTop: 12, padding: "10px 11px", borderRadius: 9,
             border: `1px dashed ${WARN}`, background: "var(--warn-soft)" },
  warnHead: { fontFamily: MONO, fontSize: 10.5, letterSpacing: ".08em",
              textTransform: "uppercase", color: WARN_TEXT, marginBottom: 4 },

  chips: { display: "flex", gap: 6, flexWrap: "wrap" },
  chip: { padding: "8px 14px", minHeight: 38, borderRadius: 99, border: `1px solid ${LINE}`,
          borderColor: LINE, background: CARD, color: MUTED, fontSize: 13.5, cursor: "pointer" },
  chipOn: { background: ACCENT, borderColor: ACCENT, color: "var(--on-accent)", fontWeight: 600 },
  chipSmall: { padding: "4px 11px", minHeight: 32, fontSize: 13 },
  socialGrid: { display: "grid", gap: "10px 12px", alignItems: "start", marginTop: 12 },
  socialCol: { fontSize: 12.5, fontWeight: 700, color: MUTED, textTransform: "uppercase",
               letterSpacing: ".06em" },
  socialPlatform: { display: "grid", gap: 2, paddingTop: 6 },
  socialHelp: { fontSize: 12.5, color: MUTED },
  socialPreview: { marginTop: 16, padding: "12px 12px 10px", borderRadius: 10,
                   border: `1px solid ${LINE}`, background: "var(--soft)" },
  socialText: { margin: 0, whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontFamily: "inherit",
                fontSize: 13.5, lineHeight: 1.5, color: TEXT },
  socialOver: { fontSize: 13, color: ACCENT, margin: "4px 0", fontWeight: 600 },
  socialSub: { fontSize: 13.5, fontWeight: 700, margin: "18px 0 6px", paddingTop: 12,
               borderTop: `1px solid ${LINE}` },
  socialTexts: { display: "grid", gap: 8 },
  socialTextRow: { display: "grid", gap: "4px 12px", alignItems: "start" },
  socialShow: { display: "grid", gap: 12, alignItems: "start" },
  socialCard: { display: "block", width: "100%", height: "auto", borderRadius: 8,
                border: `1px solid ${LINE}`, background: CARD },

  rule: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap",
          padding: "8px 10px", border: `1px solid ${LINE}`, borderRadius: 9, marginBottom: 6 },
  ruleName: { flex: 1, minWidth: 150, fontSize: 13.5, fontWeight: 600 },
  miniSeg: { display: "flex", border: `1px solid ${LINE}`, borderRadius: 7, overflow: "hidden" },
  miniBtn: { padding: "6px 11px", minHeight: 32, background: CARD, border: "none",
             color: MUTED, fontSize: 12.5, cursor: "pointer" },
  miniInclude: { background: GOOD, color: "var(--on-accent)", fontWeight: 600 },
  miniExclude: { background: ACCENT, color: "var(--on-accent)", fontWeight: 600 },
  subBtn: { padding: "6px 11px", minHeight: 32, borderRadius: 7, border: `1px solid ${LINE}`,
            background: CARD, color: MUTED, fontFamily: MONO, fontSize: 11, cursor: "pointer" },
  dropBtn: { background: "none", border: "none", color: MUTED, fontSize: 13,
             cursor: "pointer", padding: 6 },
  select: { width: "100%", minHeight: 40, marginTop: 8, padding: "0 10px",
            borderRadius: 9, border: `1px solid ${LINE}`, background: CARD,
            color: TEXT, fontSize: 13.5 },
  selectSmall: { minHeight: 34, padding: "0 8px", borderRadius: 7,
                 border: `1px solid ${LINE}`, background: CARD, fontSize: 12.5 },

  reachBox: { marginTop: 16, padding: 14, borderRadius: 10, background: "var(--soft)",
              border: `1px solid ${LINE}` },
  reachTop: { display: "flex", alignItems: "flex-start", justifyContent: "space-between",
              gap: 16, flexWrap: "wrap" },
  reachNum: { fontFamily: MONO, fontSize: 34, fontWeight: 500, letterSpacing: "-.03em",
              color: ACCENT },
  reachCap: { fontFamily: MONO, fontSize: 10.5, letterSpacing: ".08em",
              textTransform: "uppercase", color: MUTED },
  reachHint: { fontFamily: MONO, fontSize: 10.5, color: MUTED, marginTop: 6 },
  reachRoles: { display: "flex", gap: 18 },
  reachRole: { display: "grid", gap: 1 },
  reachRoleName: { fontSize: 11.5, color: MUTED },

  bars: { display: "grid", gap: 5 },
  barRow: { display: "grid", gridTemplateColumns: "minmax(90px,1fr) 2fr 42px",
            alignItems: "center", gap: 9 },
  barName: { fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis",
             whiteSpace: "nowrap" },
  barTrack: { height: 7, background: "var(--fill)", borderRadius: 99, overflow: "hidden" },
  barFill: { display: "block", height: "100%", borderRadius: 99, background: ACCENT },

  actions: { display: "flex", alignItems: "center", gap: 8, marginTop: 16, flexWrap: "wrap" },
  primary: { minHeight: 42, padding: "0 18px", borderRadius: 9, border: "none",
             background: ACCENT, color: "var(--on-accent)", fontSize: 14, fontWeight: 600, cursor: "pointer" },
  ghost: { minHeight: 42, padding: "0 16px", borderRadius: 9, border: `1px solid ${LINE}`,
           background: CARD, color: TEXT, fontSize: 14, cursor: "pointer" },
  disabled: { background: "var(--line)", color: "var(--faint)", cursor: "not-allowed" },
  flash: { fontFamily: MONO, fontSize: 12, color: GOOD },
  smallPrimary: { minHeight: 34, padding: "0 12px", borderRadius: 7, border: "none",
                  background: ACCENT, color: "var(--on-accent)", fontSize: 12.5, cursor: "pointer" },
  smallGhost: { minHeight: 34, padding: "0 12px", borderRadius: 7, border: `1px solid ${LINE}`,
                background: CARD, color: MUTED, fontSize: 12.5, cursor: "pointer" },

  reviewRow: { display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start",
               padding: "11px 12px", border: `1px solid ${LINE}`, borderRadius: 9 },
  reviewMain: { flex: 1, minWidth: 200, display: "grid", gap: 3 },
  reviewName: { fontSize: 14.5, fontWeight: 700 },
  reviewMeta: { fontFamily: MONO, fontSize: 11, color: MUTED },
  reviewDetail: { fontSize: 13, color: TEXT },
  reviewActions: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" },

  staffRow: { display: "grid", gap: 8, padding: "10px 12px", borderRadius: 9,
              border: `1px solid ${LINE}` },
  staffTop: { display: "flex", alignItems: "flex-start", justifyContent: "space-between",
              gap: 10, flexWrap: "wrap" },
  staffWho: { minWidth: 180, flex: 1 },
  staffForm: { borderTop: `1px solid ${LINE}`, paddingTop: 10 },
  domainRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
               padding: "10px 12px", border: `1px solid ${LINE}`, borderRadius: 9 },
  domainName: { flex: 1, minWidth: 160, fontFamily: MONO, fontSize: 14, fontWeight: 500 },
  domainForm: { display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" },

  whoTop: { display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap", minWidth: 0 },
  changeRow: { display: "grid", gap: 6, padding: "11px 12px", border: `1px solid ${LINE}`,
               borderRadius: 9, minWidth: 0 },
  personLine: { display: "flex", alignItems: "flex-start", gap: 10, minWidth: 0 },
  email: { fontFamily: MONO, fontSize: 12, color: TEXT, overflowWrap: "anywhere" },
  filterRow: { display: "flex", gap: 10, flexWrap: "wrap", margin: "10px 0 4px" },
  filterField: { display: "grid", gap: 4, flex: "1 1 160px", minWidth: 0 },
  filterCap: { fontSize: 12, fontWeight: 600, color: MUTED },
  filterSelect: { minHeight: 36, padding: "0 8px", borderRadius: 8, border: `1px solid ${LINE}`,
                  background: CARD, color: TEXT, fontSize: 13, width: "100%" },
  formGrid: { display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" },
  formField: { display: "grid", gap: 4, minWidth: 0 },
  formInput: { width: "100%", minHeight: 40, padding: "8px 10px", borderRadius: 8,
               border: `1px solid ${LINE}`, background: CARD, color: TEXT, fontSize: 13.5 },
  diff: { width: "100%", borderCollapse: "collapse", fontSize: 13, tableLayout: "fixed" },
  diffField: { width: 108, textAlign: "left", fontWeight: 600, fontSize: 12, color: MUTED,
               padding: "6px 8px 6px 0", borderBottom: `1px solid ${LINE}`, verticalAlign: "top" },
  diffOld: { color: MUTED, overflowWrap: "anywhere" },
  diffNew: { background: "var(--warn-soft)", fontWeight: 600, overflowWrap: "anywhere" },
  warnList: { display: "flex", gap: 6, flexWrap: "wrap" },
  warnChip: { fontSize: 12, color: WARN_TEXT, background: "var(--warn-soft)", border: `1px solid ${WARN}`,
              borderRadius: 99, padding: "2px 9px" },
  decideBox: { display: "grid", gap: 6, padding: "10px 11px", borderRadius: 9,
               border: `1px solid ${LINE}`, background: "var(--soft)" },
  fieldCap: { fontSize: 12.5, fontWeight: 600, color: TEXT, marginTop: 4 },
  extraLine: { display: "flex", alignItems: "center", gap: 8, fontSize: 13.5, padding: "5px 9px",
               borderRadius: 8, border: `1px solid ${LINE}`, background: CARD, overflowWrap: "anywhere" },
  textarea: { width: "100%", minHeight: 58, padding: "8px 10px", borderRadius: 8,
              border: `1px solid ${LINE}`, background: CARD, color: TEXT, fontSize: 13.5,
              fontFamily: DISPLAY, lineHeight: 1.45, resize: "vertical" },
  historyRow: { display: "grid", gap: 2, fontSize: 13, padding: "6px 0",
                borderBottom: `1px solid ${LINE}` },
  at: { fontFamily: MONO, fontSize: 16, color: MUTED },
  input: { flex: 1, minWidth: 160, minHeight: 42, padding: "9px 12px", borderRadius: 9,
           border: `1px solid ${LINE}`, background: "var(--soft)", color: TEXT, fontSize: 14 },
  unitRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
             padding: "9px 10px", borderBottom: `1px solid ${LINE}` },
  unitName: { flex: 1, minWidth: 160, fontSize: 13.5 },
  unitCode: { fontFamily: MONO, fontSize: 11, color: MUTED,
              border: `1px solid ${LINE}`, borderRadius: 5, padding: "1px 6px" },
  unitPlace: { display: "block", fontSize: 12, fontWeight: 400, color: MUTED, marginTop: 2 },
  unitTools: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", margin: "10px 0 0" },
  unitKids: { minHeight: 30, padding: "0 10px", borderRadius: 99, border: `1px solid ${LINE}`,
              background: "var(--soft)", color: TEXT, fontSize: 12.5, fontWeight: 600,
              cursor: "pointer", whiteSpace: "nowrap" },
  unitKidsOpen: { borderColor: ACCENT, color: ACCENT },
  unitKidsShown: { fontSize: 12.5, fontWeight: 600, color: MUTED, whiteSpace: "nowrap" },
  unitKidsNone: { fontSize: 12, color: MUTED, whiteSpace: "nowrap" },
  unitGroup: { marginLeft: 32, borderLeft: `3px solid ${ACCENT}`, background: "var(--soft)",
               borderRadius: "0 0 8px 0", marginBottom: 6 },
  unregList: { maxHeight: 180, overflowY: "auto", display: "grid", gap: 2 },
  pickBox: { maxHeight: 340, overflowY: "auto", border: `1px solid ${LINE}`, borderRadius: 9,
             padding: 2, margin: "8px 0 12px" },
  pickRow: { display: "flex", alignItems: "flex-start", gap: 9, padding: "7px 8px",
             borderBottom: `1px solid ${LINE}`, cursor: "pointer" },
  pickMain: { display: "grid", gap: 2, minWidth: 0 },
  pickTitle: { fontSize: 13.5, fontWeight: 600 },
  dateRow: { display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))" },
  // the cards of the case files waiting to be published
  pickGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10,
              alignItems: "start", maxHeight: 660, overflowY: "auto", padding: 2,
              margin: "8px 0 12px" },
  pickCard: { display: "grid", gap: 8, padding: 8, minWidth: 0, background: CARD,
              border: `1px solid ${LINE}`, borderColor: LINE, borderRadius: 10 },
  pickCardOn: { borderColor: ACCENT, boxShadow: `inset 0 0 0 1px ${ACCENT}`,
                background: "rgba(192,0,0,.04)" },
  pickLabel: { display: "grid", gap: 8, minWidth: 0, cursor: "pointer" },
  pickPic: { position: "relative", display: "flex", alignItems: "center", justifyContent: "center",
             aspectRatio: "3 / 2", borderRadius: 7, overflow: "hidden", background: "var(--soft)" },
  pickImg: { display: "block", width: "100%", height: "100%", objectFit: "cover" },
  pickCheckBox: { position: "absolute", top: 6, left: 6, display: "flex", padding: 4,
                  borderRadius: 6, background: CARD, boxShadow: "0 1px 3px rgba(0,0,0,.28)" },
  pickCheck: { width: 18, height: 18, margin: 0, accentColor: ACCENT, cursor: "pointer" },
  pickBody: { display: "grid", gap: 3, minWidth: 0 },
  pickKind: { fontFamily: MONO, fontSize: 10.5, color: MUTED },
  pickPreview: { fontSize: 12.5, lineHeight: 1.45, color: MUTED, display: "-webkit-box",
                 WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" },
  pickAreas: { fontSize: 11.5, color: MUTED },
  pickGroups: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5 },
  groupChip: { padding: "3px 10px", minHeight: 28, borderRadius: 99, border: `1px solid ${LINE}`,
               borderColor: LINE, background: CARD, color: MUTED, fontSize: 12, cursor: "pointer" },
  groupChipOn: { background: ACCENT, borderColor: ACCENT, color: "var(--on-accent)", fontWeight: 600 },
  groupUndo: { padding: "3px 4px", minHeight: 28, background: "none", border: "none", color: ACCENT,
               fontSize: 12, textDecoration: "underline", cursor: "pointer" },
  pickKey: { fontFamily: MONO, fontSize: 10, color: MUTED, overflowWrap: "anywhere" },
  pasteBox: { border: `1px solid ${LINE}`, borderRadius: 9, padding: "8px 12px", margin: "0 0 12px" },
  pasteHead: { fontSize: 13, fontWeight: 600, cursor: "pointer" },
  groupBox: { display: "grid", gap: 6, padding: "10px 12px", borderRadius: 9, margin: "0 0 12px",
              border: `1px solid ${LINE}`, background: "var(--soft)" },
  unitBox: { display: "grid", gap: 6, marginTop: 8, paddingTop: 10, borderTop: `1px solid ${LINE}` },
  rulePeople: { color: MUTED, fontSize: 12, fontWeight: 400 },
  // the list of published cases
  caseList: { display: "flex", flexDirection: "column", gap: 6, maxHeight: 720, overflowY: "auto" },
  caseGroups: { fontSize: 11.5, color: TEXT },
  ruleForm: { display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 },
  accRow: { display: "flex", justifyContent: "space-between", fontSize: 13.5, padding: "2px 0" },
  accValue: { fontVariantNumeric: "tabular-nums", fontWeight: 600 },
  ruleField: { display: "grid", gap: 4, flex: 1, minWidth: 200 },
  ruleCap: { fontSize: 13, color: TEXT, fontWeight: 600 },
  revealRow: { display: "grid", gridTemplateColumns: "minmax(180px, 1.4fr) minmax(160px, 1fr) auto auto",
               alignItems: "center", gap: 12, padding: "10px 12px",
               border: `1px solid ${LINE}`, borderRadius: 9 },
  revealMain: { display: "grid", gap: 2, minWidth: 0 },
  revealMeter: { display: "grid", gap: 4 },
  revealNums: { fontSize: 12, color: MUTED },
  confirm: { marginTop: 14, padding: 14, borderRadius: 10,
             border: `1px solid ${ACCENT}`, background: "rgba(192,0,0,.05)" },
  // An attempt named before it is set aside: the one chosen, or the list to choose from.
  attemptChosen: { display: "grid", gap: 2, padding: "8px 10px", margin: "2px 0 6px",
                   borderRadius: 8, border: `1px solid ${LINE}`, background: CARD },
  attemptList: { display: "grid", gap: 6, margin: "2px 0 6px" },
  attemptRow: { display: "flex", alignItems: "flex-start", gap: 10, padding: "8px 10px",
                borderRadius: 8, border: `1px solid ${LINE}`, background: CARD, cursor: "pointer" },
  attemptRowOn: { borderColor: ACCENT, boxShadow: `0 0 0 1px ${ACCENT}` },
  attemptRadio: { marginTop: 3, accentColor: ACCENT, flexShrink: 0 },
  attemptText: { display: "grid", gap: 2, minWidth: 0 },
  attemptTitle: { fontSize: 13.5, fontWeight: 600, color: TEXT, overflowWrap: "anywhere" },
  attemptMeta: { fontSize: 12.5, color: MUTED, lineHeight: 1.45 },
  attemptFlag: { fontSize: 12, fontWeight: 600, color: WARN_TEXT },
  confirmTitle: { fontSize: 14.5, fontWeight: 700, marginBottom: 6 },
  confirmBody: { fontSize: 13, lineHeight: 1.5, color: TEXT, margin: 0 },

  partRow: { display: "grid", gridTemplateColumns: "minmax(140px,1.4fr) 2fr 46px 62px",
             alignItems: "center", gap: 10, padding: "5px 0" },
  petalRow: { display: "grid", gap: "4px 12px", padding: "6px 0", alignItems: "center",
              gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))" },
  petalWord: { fontSize: 13, color: TEXT, lineHeight: 1.4 },
  petalCases: { display: "block", fontSize: 12, color: MUTED },
  solveCase: { fontSize: 14, color: TEXT, marginTop: 6 },
  rowGlyph: { display: "inline-flex", verticalAlign: "-3px", marginRight: 7 },
  partName: { fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" },
  partPct: { fontFamily: MONO, fontSize: 13, textAlign: "right" },

  /* Quiet on purpose. The marks identify the system and stay in the
     background. */
  colophon: { display: "grid", gap: 7, justifyItems: "center", textAlign: "center",
              marginTop: 24, paddingTop: 16, borderTop: `1px solid ${LINE}`,
              opacity: 0.78 },
  colophonCompact: { display: "grid", gap: 6, justifyItems: "center",
                     textAlign: "center", marginTop: 16, paddingTop: 12,
                     borderTop: `1px solid ${LINE}`, opacity: 0.7 },
  colophonMarks: { display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
                   justifyContent: "center" },
  markWide: { height: 22, width: "auto" },
  markSeal: { height: 22, width: "auto" },
  colophonName: { fontSize: 10.5, color: MUTED, lineHeight: 1.45, maxWidth: "52ch" },
  colophonSep: { color: LINE },
  credits: { display: "grid", gap: 1, marginTop: 2 },
  creditsCap: { fontFamily: MONO, fontSize: 9, letterSpacing: ".14em",
                textTransform: "uppercase", color: MUTED, marginBottom: 2 },
  creditRow: { display: "flex", gap: 6, justifyContent: "center", flexWrap: "wrap",
               alignItems: "baseline" },
  creditName: { fontSize: 11, fontWeight: 600, color: MUTED },
  creditRole: { fontSize: 10.5, color: MUTED },
  offline: { fontSize: 13, lineHeight: 1.5, color: WARN_TEXT, background: "var(--warn-soft)",
             border: `1px solid ${WARN}`, borderRadius: 8, padding: "9px 12px",
             margin: "0 0 12px" },
  errline: { fontSize: 13, color: ACCENT, background: "rgba(192,0,0,.07)",
             border: `1px solid ${ACCENT}`, borderRadius: 8, padding: "9px 12px",
             margin: "0 0 12px" },
  demo: { fontSize: 11.5, color: MUTED, textAlign: "center", marginTop: 18 },

  // One column that a wide table cannot push past the screen: the table scrolls
  // inside its card instead of the page scrolling sideways on a phone.
  stack: { display: "grid", gap: 12, gridTemplateColumns: "minmax(0, 1fr)" },

  picRow: { display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" },
  awEmpty: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10,
             flexWrap: "wrap", border: `1px dashed ${LINE}`, borderRadius: 10,
             padding: "10px 12px", margin: "0 0 12px" },
  awEmptyText: { fontSize: 13, color: MUTED },
  picFrame: { width: 210, maxWidth: "100%", aspectRatio: "3 / 2", borderRadius: 9,
              overflow: "hidden", background: "var(--fill)", border: `1px solid ${LINE}`,
              display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 },
  picImg: { width: "100%", height: "100%", objectFit: "cover", display: "block" },
  picEmpty: { fontSize: 12.5, color: MUTED, padding: 12, textAlign: "center" },
  picSide: { flex: 1, minWidth: 200, display: "grid", gap: 6, alignContent: "start" },
  picSource: { fontSize: 13.5, fontWeight: 600 },
  picActions: { display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" },

  newsField: { display: "grid", gap: 5, marginTop: 12 },
  newsCount: { fontSize: 12, color: MUTED, lineHeight: 1.45 },
  newsDates: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
               gap: "0 12px" },
  newsPreview: { border: `1px solid ${LINE}`, borderLeft: `3px solid ${ACCENT}`,
                 borderRadius: 9, padding: "10px 12px", background: "var(--soft)" },
  newsPreviewTitle: { fontSize: 15, fontWeight: 700, overflowWrap: "anywhere" },
  newsPreviewDate: { fontSize: 12, color: MUTED, marginTop: 2 },
  newsPreviewBody: { fontSize: 13.5, lineHeight: 1.55, margin: "6px 0 0", whiteSpace: "pre-line",
                     overflowWrap: "anywhere" },
  newsPreviewLink: { display: "inline-block", marginTop: 6, fontSize: 12.5, color: ACCENT,
                     fontWeight: 600, overflowWrap: "anywhere" },
  awardTop: { display: "flex", alignItems: "flex-start", gap: 10 },
  holders: { borderTop: `1px solid ${LINE}`, marginTop: 6, paddingTop: 8, display: "grid", gap: 6 },
  holderRow: { display: "flex", alignItems: "center", gap: 9 },
  holderName: { fontSize: 13, fontWeight: 600, overflowWrap: "anywhere" },
  newsRow: { display: "grid", gap: 6, padding: "11px 12px", border: `1px solid ${LINE}`,
             borderRadius: 9, minWidth: 0 },
  newsRowTitle: { fontSize: 14.5, fontWeight: 700, minWidth: 0, overflowWrap: "anywhere" },
  newsRowMeta: { fontSize: 12, color: MUTED },
  newsEnglish: { borderLeft: `2px solid ${LINE}`, padding: "2px 0 2px 12px", margin: "4px 0 12px" },
  mailReach: { fontSize: 13.5, lineHeight: 1.5, margin: "14px 0 0", padding: "8px 11px",
               borderRadius: 9, background: "var(--soft)", color: TEXT },
  mailChip: { display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13,
              padding: "3px 4px 3px 10px", borderRadius: 99, border: `1px solid ${LINE}` },
  mailChipX: { border: "none", background: "transparent", color: MUTED, cursor: "pointer",
               fontSize: 12, padding: "2px 6px", borderRadius: 99 },
  newsRowBody: { fontSize: 13, lineHeight: 1.5, margin: 0, whiteSpace: "pre-line",
                 overflowWrap: "anywhere", color: TEXT },
  headRow: { display: "flex", alignItems: "center", justifyContent: "space-between",
             gap: 10, flexWrap: "wrap", marginBottom: 10 },
  versionActions: { display: "inline-flex", gap: 6, flexWrap: "wrap" },
  miniOn: { background: TEXT, color: "var(--card)", fontWeight: 600 },
  inlineLink: { color: ACCENT, fontWeight: 600, textDecoration: "underline",
                textUnderlineOffset: 2 },
  linkBtn: { justifySelf: "start", background: "none", border: "none", padding: "6px 0",
             color: ACCENT, fontSize: 13, fontWeight: 600, cursor: "pointer",
             textDecoration: "underline", textUnderlineOffset: 2, textAlign: "left" },
  hintStrong: { fontSize: 13.5, color: TEXT, fontWeight: 600, margin: "8px 0" },

  reportGroup: { display: "grid", gap: 8, padding: "12px 12px 10px",
                 border: `1px solid ${LINE}`, borderRadius: 10 },
  reportRow: { display: "grid", gap: 6, padding: "10px 0 2px", borderTop: `1px solid ${LINE}` },
  reportTop: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
  reportBody: { fontSize: 14, lineHeight: 1.5, margin: 0, whiteSpace: "pre-wrap" },
  reportClose: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" },
  closeNote: { fontSize: 13, color: TEXT, flex: 1, minWidth: 160 },
  reporter: { fontSize: 13, fontWeight: 600, color: TEXT, margin: "6px 0 0" },
  reportMedal: { display: "flex", gap: 8, alignItems: "center", fontSize: 13, color: TEXT,
                 margin: "8px 0 0" },

  fileRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginTop: 4 },
  fileLabel: { position: "relative", display: "inline-flex", alignItems: "center",
               minHeight: 38, padding: "0 14px", borderRadius: 9, border: `1px solid ${LINE}`,
               background: CARD, color: TEXT, fontSize: 13.5, cursor: "pointer" },
  fileInput: { position: "absolute", width: 1, height: 1, opacity: 0, overflow: "hidden" },
  fileNames: { fontFamily: MONO, fontSize: 12, color: MUTED, overflowWrap: "anywhere" },
  problemList: { margin: "4px 0 0", paddingLeft: 18, fontSize: 12.5, lineHeight: 1.5,
                 color: TEXT },

  toggleRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
               margin: "4px 0 12px" },
  stateDot: { width: 9, height: 9, borderRadius: 99, flexShrink: 0 },
  toggleText: { fontSize: 13.5, fontWeight: 600, flex: 1, minWidth: 180 },
  visList: { display: "grid", gap: 0, margin: "4px 0 6px" },
  visRow: { display: "flex", alignItems: "center", gap: 10, padding: "10px 0",
            borderTop: `1px solid ${LINE}` },
  visRowAside: { opacity: 0.55 },
  visText: { display: "grid", gap: 2, flex: 1, minWidth: 0 },
  visName: { fontSize: 13.5, fontWeight: 600, color: TEXT },
  visWhatLine: { fontSize: 12.5, lineHeight: 1.45, color: MUTED },
  limitField: { display: "grid", gap: 4, flex: 1, minWidth: 150 },

  focusBox: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
              padding: "10px 12px", margin: "4px 0 10px", borderRadius: 9,
              border: `1px solid ${GOOD}`, background: "rgba(78,124,89,.07)", fontSize: 13.5 },
  loopRow: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap",
             padding: "10px 12px", border: `1px solid ${LINE}`, borderRadius: 9 },
  loopText: { flex: 1, minWidth: 220, fontSize: 13.5, lineHeight: 1.5 },

  table: { width: "100%", borderCollapse: "collapse", fontSize: 13.5, margin: "6px 0 4px" },
  th: { fontWeight: 600, fontSize: 12, color: MUTED, padding: "6px 8px",
        borderBottom: `1px solid ${LINE}`, whiteSpace: "nowrap" },
  td: { padding: "7px 8px", borderBottom: `1px solid ${LINE}` },
  tdNum: { padding: "7px 8px", borderBottom: `1px solid ${LINE}`, textAlign: "right",
           fontVariantNumeric: "tabular-nums" },
};
