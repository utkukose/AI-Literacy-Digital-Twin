/* The scenes a contest moves, and the words that go with them.

   Six scenes, each set somewhere in Isparta: a rose garden kept alive, the
   campus sky cleared of carbon, Eğirdir Lake brought back to life, the climb
   to the top of Davraz, the bees of Kuyucak's lavender field fed, and a
   forest planted on a slope above Gölcük. A scene is drawn from two numbers
   the server gives: how far it has come (progress, 0 to 1) and how lively it
   is (pulse, 1 just after a solve, falling while nobody solves anything).
   Progress grows the scene; a low pulse makes the roses droop, the smoke come
   back, the fish wait for food, the mist come down on the mountain, the
   lavender fade and the saplings go thirsty, so a scene has to be kept going
   as well as finished. A plain contest has no scene: a still ring fills
   towards the goal, in the screen's own colours.

   Each scene also has its words for the moments of a contest: a line after
   each try, a closing message for reaching the goal and for falling short of
   it, and its message about what it stands for outside the game.

   This file imports nothing and holds no state, so a screen built as a single
   file can carry it. Animations are CSS (SCENE_CSS), and stop for anyone who
   asks the system for less motion. */

const csClamp = (x) => Math.max(0, Math.min(1, Number(x) || 0));
const csLerp = (a, b, t) => a + (b - a) * t;
const csHex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
export function mixColour(a, b, t) {
  const [r1, g1, b1] = csHex(a), [r2, g2, b2] = csHex(b), k = csClamp(t);
  const h = (x) => Math.round(x).toString(16).padStart(2, "0");
  return `#${h(csLerp(r1, r2, k))}${h(csLerp(g1, g2, k))}${h(csLerp(b1, b2, k))}`;
}
/* A number that is the same for the same seed, for placing things. */
const csRand = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const SCENE_KEYS = ["rose", "sky", "lake", "summit", "lavender", "forest", "plain"];

/* For each scene: its name, what it asks, its story, the sentence for each of
   six stages and for when it has gone quiet; the line after a try that
   solves a case (solved) and after one that does not (missed); the heading
   and the closing message for reaching the goal (winHead, win) and for
   falling short of it (loseHead, lose); and the scene's message, what it
   stands for outside the game (lesson). The figures in the messages come
   from the sources named in them: the International Energy Agency (data
   centres, 2025), Türkiye's General Directorate of Forestry (forest fires,
   2025) and the FAO (pollinators). */
export const SCENE_TEXT = {
  tr: {
    rose: {
      name: "Gül Bahçesi", verb: "Gül bahçesini yaşatın",
      story: "Isparta'nın gül bahçesini birlikte yaşatın. Her doğru çözüm bahçeye su taşır."
        + " Birkaç gün su gelmezse güller boynunu büker.",
      stages: ["Fidanlar su bekliyor.", "İlk yapraklar çıktı.", "Tomurcuklar belirdi.",
               "Güller açmaya başladı.", "Bahçe neredeyse tam çiçekte.", "Bahçe tam çiçekte."],
      thirsty: "Bahçe susadı. Bugünkü bir çözüm onu yeniden canlandırır.",
      solved: ["Bahçeye bir kova su taşıdın. Güller bunu hemen hissetti.",
               "Toprak suyu aldı, yeni bir tomurcuk yolda.",
               "Bir çözüm daha, bahçeye bir can suyu daha."],
      missed: ["Bu kez kova yolda döküldü. Geri bildirimlere göz at, bir dahaki sefere su yerine"
                 + " ulaşır.",
               "Bahçe biraz daha bekleyecek. Doğru çözüm suyu ona ulaştıracak."],
      winHead: "Bahçe tam çiçekte!",
      win: "Her gün taşınan biraz su bunu başardı. Bahçe, emeği geçen herkesin.",
      loseHead: "Bahçe bu kez tam açmadı",
      lose: "Taşınan her kova yine de toprağa işledi. Bir sonraki yarışmada bahçe daha erken"
        + " açabilir.",
      lesson: "Isparta gülü yılda bir kez, birkaç haftalığına açar. Çiçekleri sabahın erken"
        + " saatlerinde elle toplanır ve bir kilogram gül yağı için tonlarca çiçek gerekir."
        + " Değerli olan her şey gibi yapay zekâ okuryazarlığı da bir günde değil, her gün"
        + " biraz emekle büyür.",
    },
    sky: {
      name: "Temiz Gökyüzü", verb: "Kampüsün karbonunu azaltın",
      story: "Kampüsün karbon salımını birlikte azaltın. Her doğru çözüm bir bacayı söndürür,"
        + " çatılara güneş paneli ekler, kampüse fidan diker.",
      stages: ["Kampüsün üstünde is ve duman var.", "Bacalardan biri söndü.",
               "Çatılara güneş panelleri kondu.", "Gökyüzü açılıyor, fidanlar dikildi.",
               "Hava neredeyse tertemiz.", "Kampüsün göğü tertemiz."],
      thirsty: "Duman geri dönmeye başladı. Yeni bir çözüm onu dağıtır.",
      solved: ["Bir baca daha söndü. Kampüsün havası biraz daha temiz.",
               "Çatıya bir güneş paneli daha kondu.",
               "Kampüse bir fidan daha dikildi."],
      missed: ["Bu deneme dumanı dağıtmadı. Geri bildirimlere göz at, bir dahaki sefere bir baca"
                 + " söner.",
               "Gökyüzü biraz daha bekleyecek. Doğru çözüm bir bacayı söndürecek."],
      winHead: "Gökyüzü tertemiz!",
      win: "Her doğru çözüm bir bacayı söndürdü, çatılara güneş taşıdı ve kampüse bir fidan"
        + " dikti.",
      loseHead: "Gökyüzü bu kez tam açılmadı",
      lose: "Söndürülen her baca yine de havayı biraz temizledi. Bir sonraki yarışmada gökyüzü"
        + " tamamen açılabilir.",
      lesson: "Yapay zekâ araçlarına gönderilen her istek bir veri merkezinde elektrik harcar."
        + " Uluslararası Enerji Ajansı'na göre veri merkezlerinin elektrik tüketiminin 2030'a"
        + " kadar iki katından fazla artması bekleniyor. Soruyu bir kerede iyi sormak ve gereksiz"
        + " istekten kaçınmak da karbonu azaltmanın bir yoludur.",
    },
    lake: {
      name: "Eğirdir Gölü", verb: "Göldeki canlıları besleyin",
      story: "Eğirdir Gölü'nü ve canlılarını birlikte besleyin. Her doğru çözüm göle temiz su"
        + " ve yem taşır, balıklar ve kuşlar geri döner.",
      stages: ["Göl bulanık, balıklar aç.", "Su durulmaya başladı.", "Balıklar geri döndü.",
               "Kuşlar göle indi.", "Göl canlanıyor.", "Göl yeniden hayat dolu."],
      thirsty: "Balıklar yem bekliyor. Bugünkü bir çözüm onları doyurur.",
      solved: ["Göle bir kova temiz su ve biraz yem taşıdın.",
               "Su biraz daha duruldu, balıklar yüzeye yaklaştı.",
               "Bir çözüm daha, göle bir can daha."],
      missed: ["Bu deneme göle ulaşmadı. Geri bildirimlere göz at, bir dahaki sefere yem yerine"
                 + " ulaşır.",
               "Balıklar biraz daha bekleyecek. Doğru çözüm onları doyuracak."],
      winHead: "Göl yeniden hayat dolu!",
      win: "Balıklar ve kuşlar her doğru çözümle geri döndü.",
      loseHead: "Göl bu kez tam canlanmadı",
      lose: "Taşınan her kova yine de suyu biraz daha durulttu. Bir sonraki yarışmada göl"
        + " tamamen canlanabilir.",
      lesson: "Eğirdir Gölü Türkiye'nin en büyük tatlı su göllerinden biridir ve Isparta'nın"
        + " içme suyunun bir kısmı bu gölden karşılanır. Son yıllarda kuraklık ve aşırı su"
        + " kullanımı yüzünden suyu belirgin biçimde çekildi. Ortak bir kaynağı korumak herkesin"
        + " işidir. Paylaştığın bilgiyi doğrulamak da hepimizin yararlandığı bilgi kaynağını"
        + " temiz tutar.",
    },
    summit: {
      name: "Davraz Zirvesi", verb: "Davraz'ın zirvesine tırmanın",
      story: "Davraz'ın zirvesine birlikte tırmanın. Her doğru çözüm ekibi patikada biraz daha"
        + " yukarı taşır.",
      stages: ["Ekip dağın eteğinde.", "Patikada ilk adımlar atıldı.", "İlk kampa varıldı.",
               "Yolun yarısı geride kaldı.", "Zirve göründü.",
               "Davraz'ın zirvesine bayrak dikildi."],
      thirsty: "Dağa sis çöktü. Yeni bir çözüm yolu yeniden açar.",
      solved: ["Ekip patikada bir adım daha yükseldi.",
               "Bir kamp daha yaklaştı. Zirve her çözümle biraz daha yakın.",
               "Halat sağlam, adım güvenli. Bir çözüm daha."],
      missed: ["Bu adımda ayak kaydı. Geri bildirimlere göz at, bir dahaki adım daha sağlam"
                 + " olur.",
               "Ekip biraz soluklanacak. Doğru çözüm yolu yeniden açacak."],
      winHead: "Zirveye bayrak dikildi!",
      win: "Zirveye her doğru çözümle, adım adım çıkıldı.",
      loseHead: "Zirve bu kez uzak kaldı",
      lose: "Atılan her adım yine de yolu açtı. Bir sonraki yarışmada bayrak zirvede"
        + " dalgalanabilir.",
      lesson: "Dağcılar zirveye ip takımıyla çıkar ve tırmanmaya başlamadan önce birbirinin"
        + " düğümünü kontrol eder. Yapay zekânın verdiği bir yanıtı da tek başına kabul etmeyiz:"
        + " Kaynağına bakar, önemliyse başka biriyle birlikte kontrol ederiz.",
    },
    lavender: {
      name: "Lavanta Tarlası", verb: "Arıları besleyin",
      story: "Kuyucak'ın lavanta tarlasında arıları birlikte besleyin. Her doğru çözüm tarlaya"
        + " bir sıra lavanta ekler, arılar çiçekten çiçeğe dolaşıp kovanı balla doldurur."
        + " Birkaç gün çözüm gelmezse çiçekler solar, arılar kovana çekilir.",
      stages: ["Tarla boş, arılar kovanda.", "İlk filizler çıktı.", "Lavanta sıraları yeşerdi.",
               "Çiçekler mora döndü, arılar uçuşuyor.", "Kovan dolmaya başladı.",
               "Tarla mor, kovan bal dolu."],
      thirsty: "Çiçekler soluyor, arılar kovana döndü. Bugünkü bir çözüm onları yeniden uçurur.",
      solved: ["Tarlaya bir sıra lavanta daha eklendi.", "Bir arı daha nektar buldu.",
               "Kovana bir damla bal daha."],
      missed: ["Bu deneme bir çiçek açtırmadı. Geri bildirimlere göz at, bir dahaki sefere tarla"
                 + " mora keser.",
               "Arılar biraz daha bekleyecek. Doğru çözüm onlara nektar taşıyacak."],
      winHead: "Kovan bal dolu!",
      win: "Arılar her doğru çözümle bir çiçeğe daha kondu ve tarla mora kesti.",
      loseHead: "Kovan bu kez dolmadı",
      lose: "Açılan her çiçek yine de arılara yol oldu. Bir sonraki yarışmada kovan dolabilir.",
      lesson: "Isparta'nın Kuyucak köyü lavanta tarlalarıyla tanınır, tarlalar temmuzda birkaç"
        + " haftalığına mora keser. BM Gıda ve Tarım Örgütü'ne (FAO) göre gıda için yetiştirilen,"
        + " meyve ya da tohum veren ürünlerin dörtte üçü en azından kısmen arılar gibi"
        + " tozlayıcılara bağlıdır. Arı çiçekten çiçeğe yalnızca işe yarayanı taşır. Bilgiyi"
        + " paylaşırken sen de yalnızca doğruladığını taşı.",
    },
    forest: {
      name: "Orman Yamacı", verb: "Yamaca orman dikin",
      story: "Gölcük'e bakan yamaca birlikte bir orman dikin. Her doğru çözüm yamaca bir fidan"
        + " diker, fidanlar büyüdükçe kuşlar ve sincaplar gelir. Birkaç gün çözüm gelmezse"
        + " fidanlar susuz kalır.",
      stages: ["Yamaç fidan bekliyor.", "İlk fidanlar dikildi.", "Fidanlar boy atıyor.",
               "Kuşlar yuva kurdu.", "Yamaç yeşile döndü.", "Yamaçta bir orman var."],
      thirsty: "Fidanlar susadı. Bugünkü bir çözüm onları yeniden canlandırır.",
      solved: ["Yamaca bir fidan daha dikildi.", "Fidanlar bir boy daha uzadı.",
               "Bir kuş daha yuva kurdu."],
      missed: ["Bu deneme bir fidan dikmedi. Geri bildirimlere göz at, bir dahaki sefere fidan"
                 + " toprağa iner.",
               "Yamaç biraz daha bekleyecek. Doğru çözüm bir fidan dikecek."],
      winHead: "Yamaçta bir orman var!",
      win: "Her doğru çözüm toprağa bir fidan bıraktı, fidanlar da ormana dönüştü.",
      loseHead: "Orman bu kez tamamlanmadı",
      lose: "Dikilen her fidan yine de kök saldı. Bir sonraki yarışmada yamaç tamamen"
        + " yeşerebilir.",
      lesson: "Bir orman yıllarca büyür ama tek bir kıvılcımla yanabilir. Orman Genel"
        + " Müdürlüğü'ne göre orman yangınlarının yüzde 90'ı insan kaynaklı nedenlerle başlıyor."
        + " Doğrulanmamış bir bilgi de tek bir paylaşımla kıvılcım gibi yayılır. Paylaşmadan önce"
        + " bir an durup kontrol etmek bu kıvılcımı söndürür.",
    },
    plain: {
      name: "Sade", verb: "Hedefe ulaşın",
      story: "Yarışmanın vakalarını çözün. Her doğru çözüm hedefe bir adım daha yaklaştırır.",
      stages: ["Henüz çözüm yok.", "İlk çözümler geldi.", "Hedefin dörtte biri geride kaldı.",
               "Yolun yarısı geride kaldı.", "Hedefe az kaldı.", "Hedefe ulaşıldı."],
      thirsty: "Bir süredir yeni çözüm gelmedi.",
      solved: ["Bir vaka daha çözüldü.", "Hedefe bir adım daha yaklaşıldı."],
      missed: ["Bu deneme çözüm sayılmadı. Geri bildirimlere göz at, bir dahaki sefere hedefe"
                 + " yaklaşırsın."],
      winHead: "Hedefe ulaşıldı!",
      win: "Her doğru çözüm bu sonuca bir parça ekledi.",
      loseHead: "Hedefe bu kez ulaşılamadı",
      lose: "Çözülen her vaka yine de yeni bir şey öğretti. Bir sonraki yarışmada hedef daha"
        + " yakın olabilir.",
      lesson: null,
    },
  },
  en: {
    rose: {
      name: "Rose Garden", verb: "Keep the rose garden alive",
      story: "Keep Isparta's rose garden alive together. Every right answer carries water to"
        + " the garden. If no water comes for a few days, the roses droop.",
      stages: ["The seedlings are waiting for water.", "The first leaves are out.",
               "Buds have appeared.", "The roses are starting to open.",
               "The garden is nearly in full bloom.", "The garden is in full bloom."],
      thirsty: "The garden is thirsty. A solve today brings it back.",
      solved: ["You carried a bucket of water to the garden. The roses felt it at once.",
               "The soil took the water, and a new bud is on its way.",
               "One more solve, one more drink for the garden."],
      missed: ["This time the bucket spilled on the way. Look over the feedback, and next time"
                 + " the water gets there.",
               "The garden will wait a little longer. A right answer will bring it water."],
      winHead: "The garden is in full bloom!",
      win: "A little water carried every day did it. The garden belongs to everyone who worked"
        + " for it.",
      loseHead: "The garden did not fully bloom this time",
      lose: "Every bucket still soaked into the soil. Next time the garden may bloom sooner.",
      lesson: "The Isparta rose blooms once a year, for a few weeks. Its flowers are picked by"
        + " hand early in the morning, and a kilogram of rose oil takes tonnes of them. Like"
        + " everything of value, AI literacy grows with a little work every day, not in a"
        + " single day.",
    },
    sky: {
      name: "Clean Sky", verb: "Cut the campus's carbon",
      story: "Cut the campus's carbon together. Every right answer puts out a chimney, adds a"
        + " solar panel to a roof and plants a sapling on campus.",
      stages: ["Smoke and soot hang over the campus.", "One chimney has gone out.",
               "Solar panels are on the roofs.", "The sky is clearing and saplings are in.",
               "The air is nearly clean.", "The sky over the campus is clean."],
      thirsty: "The smoke is creeping back. A new solve clears it.",
      solved: ["Another chimney has gone out. The air over the campus is a little cleaner.",
               "One more solar panel is on a roof.",
               "Another sapling has been planted on campus."],
      missed: ["This try did not clear the smoke. Look over the feedback, and next time a"
                 + " chimney goes out.",
               "The sky will wait a little longer. A right answer will put out a chimney."],
      winHead: "The sky is clean!",
      win: "Every right answer put out a chimney, brought the sun to a roof and planted a"
        + " sapling on campus.",
      loseHead: "The sky did not fully clear this time",
      lose: "Every chimney put out still made the air a little cleaner. Next time the sky may"
        + " clear completely.",
      lesson: "Every request sent to an AI tool uses electricity in a data center. The"
        + " International Energy Agency expects the electricity used by data centers to more"
        + " than double by 2030. Asking a question well the first time, and skipping requests"
        + " that are not needed, is also a way to cut carbon.",
    },
    lake: {
      name: "Eğirdir Lake", verb: "Feed the life in the lake",
      story: "Feed Eğirdir Lake and its creatures together. Every right answer brings clean"
        + " water and food, and the fish and the birds come back.",
      stages: ["The lake is murky and the fish are hungry.", "The water is clearing.",
               "The fish are back.", "Birds have landed on the lake.",
               "The lake is coming to life.", "The lake is full of life again."],
      thirsty: "The fish are waiting for food. A solve today feeds them.",
      solved: ["You brought a bucket of clean water and some food to the lake.",
               "The water is a little clearer, and the fish come up closer.",
               "One more solve, one more life for the lake."],
      missed: ["This try did not reach the lake. Look over the feedback, and next time the food"
                 + " gets there.",
               "The fish will wait a little longer. A right answer will feed them."],
      winHead: "The lake is full of life again!",
      win: "The fish and the birds came back with every right answer.",
      loseHead: "The lake did not fully come back this time",
      lose: "Every bucket still made the water a little clearer. Next time the lake may come"
        + " fully back to life.",
      lesson: "Eğirdir Lake is one of Türkiye's largest freshwater lakes, and part of Isparta's"
        + " drinking water comes from it. In recent years drought and heavy water use have made"
        + " its water recede markedly. Looking after a shared resource is everyone's job."
        + " Checking what you share keeps the information we all draw on clean, too.",
    },
    summit: {
      name: "Davraz Summit", verb: "Climb to the top of Davraz",
      story: "Climb to the top of Davraz together. Every right answer takes the party a little"
        + " further up the trail.",
      stages: ["The party is at the foot of the mountain.", "The first steps are on the trail.",
               "The first camp is reached.", "Half the way is behind.",
               "The summit is in sight.", "A flag stands on the top of Davraz."],
      thirsty: "Mist has come down on the mountain. A new solve opens the way again.",
      solved: ["The party has climbed one more step up the trail.",
               "Another camp is closer. The summit comes nearer with every solve.",
               "The rope holds and the step is safe. One more solve."],
      missed: ["A foot slipped on this step. Look over the feedback, and the next step will be"
                 + " surer.",
               "The party will catch its breath. A right answer will open the way again."],
      winHead: "A flag stands on the summit!",
      win: "The summit was reached step by step, one right answer at a time.",
      loseHead: "The summit stayed out of reach this time",
      lose: "Every step taken still opened the way. Next time the flag may fly on the top.",
      lesson: "Climbers go up on a rope team and check each other's knots before they set off."
        + " An answer from an AI deserves the same: We do not take it on its own, we look at its"
        + " source and, when it matters, check it with someone else.",
    },
    lavender: {
      name: "Lavender Field", verb: "Feed the bees",
      story: "Feed the bees in the lavender field of Kuyucak together. Every right answer adds a"
        + " row of lavender, and the bees go from flower to flower and fill the hive with honey."
        + " If no solve comes for a few days, the flowers fade and the bees stay in the hive.",
      stages: ["The field is bare and the bees stay in the hive.", "The first shoots are out.",
               "The rows of lavender are green.",
               "The flowers have turned purple and the bees are out.",
               "The hive is filling up.", "The field is purple and the hive is full of honey."],
      thirsty: "The flowers are fading and the bees have gone back to the hive. A solve today"
        + " gets them flying again.",
      solved: ["Another row of lavender is in the field.", "One more bee has found nectar.",
               "One more drop of honey in the hive."],
      missed: ["This try did not make a flower open. Look over the feedback, and next time the"
                 + " field turns purple.",
               "The bees will wait a little longer. A right answer will bring them nectar."],
      winHead: "The hive is full of honey!",
      win: "With every right answer the bees found one more flower, and the field turned purple.",
      loseHead: "The hive did not fill this time",
      lose: "Every flower that opened still showed the bees the way. Next time the hive may"
        + " fill.",
      lesson: "The village of Kuyucak in Isparta is known for its lavender fields, which turn"
        + " purple for a few weeks in July. According to the UN's Food and Agriculture"
        + " Organization (FAO), three out of four crops grown for food that give fruit or seeds"
        + " depend at least in part on pollinators such as bees. A bee carries only what is"
        + " useful from flower to flower. When you pass information on, carry only what you have"
        + " checked.",
    },
    forest: {
      name: "Forest Slope", verb: "Plant a forest on the slope",
      story: "Plant a forest together on the slope above Gölcük. Every right answer plants a"
        + " sapling, and as the saplings grow the birds and the squirrels come. If no solve"
        + " comes for a few days, the saplings go thirsty.",
      stages: ["The slope is waiting for saplings.", "The first saplings are in.",
               "The saplings are growing.", "Birds have built nests.",
               "The slope has turned green.", "There is a forest on the slope."],
      thirsty: "The saplings are thirsty. A solve today brings them back.",
      solved: ["Another sapling has been planted on the slope.",
               "The saplings have grown a little taller.", "Another bird has built a nest."],
      missed: ["This try did not plant a sapling. Look over the feedback, and next time a"
                 + " sapling goes in.",
               "The slope will wait a little longer. A right answer will plant a sapling."],
      winHead: "A forest stands on the slope!",
      win: "Every right answer left a sapling in the ground, and the saplings became a forest.",
      loseHead: "The forest was not finished this time",
      lose: "Every sapling planted still took root. Next time the whole slope may turn green.",
      lesson: "A forest takes years to grow and can burn from a single spark. According to"
        + " Türkiye's General Directorate of Forestry, nine out of ten forest fires start from"
        + " human causes. An unchecked claim also spreads like a spark with a single share."
        + " Stopping for a moment to check before you share puts that spark out.",
    },
    plain: {
      name: "Plain", verb: "Reach the goal",
      story: "Solve the contest's cases. Every right answer takes you a step closer to the goal.",
      stages: ["No solves yet.", "The first solves are in.", "A quarter of the goal is behind.",
               "Half the way is behind.", "The goal is close.", "The goal is reached."],
      thirsty: "No new solve for a while.",
      solved: ["One more case solved.", "One step closer to the goal."],
      missed: ["This try is not a solve. Look over the feedback, and next time you get closer to"
                 + " the goal."],
      winHead: "The goal is reached!",
      win: "Every right answer added a piece to it.",
      loseHead: "The goal was not reached this time",
      lose: "Every case solved still taught something new. Next time the goal may be closer.",
      lesson: null,
    },
  },
};

const csWords = (scene, lang) => {
  const all = SCENE_TEXT[lang] ?? SCENE_TEXT.tr;
  return all[scene] ?? all.rose;
};

/* The sentence for where a scene stands. */
export function sceneWords(scene, progress, pulse, lang = "tr") {
  const words = csWords(scene, lang);
  const p = csClamp(progress);
  if (p > 0 && p < 1 && pulse < 0.3) return words.thirsty;
  const i = p >= 1 ? 5 : p === 0 ? 0 : Math.min(4, 1 + Math.floor(p * 4));
  return words.stages[i];
}

/* The line after a try, solved or not. `n` picks one of the scene's lines, so
   the same try always reads the same and the next one reads differently. */
export function tryLine(scene, solved, n, lang = "tr") {
  const lines = csWords(scene, lang)[solved ? "solved" : "missed"];
  return lines[Math.abs(Math.round(Number(n) || 0)) % lines.length];
}

/* The contest's message: its own when an administrator wrote one, else the
   scene's. A plain contest has none of its own. */
export function lessonOf(scene, lang = "tr", own = null) {
  return own?.lesson || csWords(scene, lang).lesson || null;
}

/* The closing words for a result ('win' or 'lose'): the scene's heading, the
   contest's own closing message or the scene's, and the message. */
export function closingWords(scene, result, lang = "tr", own = null) {
  const w = csWords(scene, lang);
  const win = result === "win";
  return {
    head: win ? w.winHead : w.loseHead,
    body: (win ? own?.win : own?.lose) || (win ? w.win : w.lose),
    lesson: lessonOf(scene, lang, own),
  };
}

/* What is left until a moment, in whole days, hours, minutes and seconds. */
export function timeLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600),
           m: Math.floor((s % 3600) / 60), s: s % 60, over: ms <= 0 };
}

export const SCENE_CSS = `
.cs-svg { display: block; width: 100%; height: auto; }
.cs-frame { border-radius: 12px; overflow: hidden; position: relative; background: #DDE8EE;
  box-shadow: inset 0 0 0 1px rgba(0,0,0,.06); }
:root[data-theme="dark"] .cs-frame { filter: brightness(.86) saturate(.95); }
@keyframes cs-sway { 0%, 100% { transform: rotate(-2.5deg); } 50% { transform: rotate(2.5deg); } }
.cs-sway { transform-box: fill-box; transform-origin: 50% 100%;
  animation: cs-sway 5.5s ease-in-out infinite; }
@keyframes cs-rain { 0% { transform: translateY(0); opacity: 0; } 15% { opacity: .9; }
  100% { transform: translateY(70px); opacity: 0; } }
.cs-rain { animation: cs-rain 1.5s linear infinite; }
@keyframes cs-drop { 0% { transform: translateY(-16px); opacity: 0; } 20% { opacity: 1; }
  100% { transform: translateY(30px); opacity: 0; } }
.cs-drop { animation: cs-drop 1.7s ease-in infinite; }
@keyframes cs-rise { 0% { transform: translateY(0) scale(.55); opacity: 0; }
  25% { opacity: .8; } 100% { transform: translateY(-44px) scale(1.5); opacity: 0; } }
.cs-puff { transform-box: fill-box; transform-origin: center;
  animation: cs-rise 4.2s ease-out infinite; }
@keyframes cs-swim { 0%, 100% { transform: translateX(0) scaleX(1); }
  49% { transform: translateX(var(--d, 46px)) scaleX(1); }
  51% { transform: translateX(var(--d, 46px)) scaleX(-1); }
  99% { transform: translateX(0) scaleX(-1); } }
.cs-swim { transform-box: fill-box; transform-origin: center;
  animation: cs-swim 11s ease-in-out infinite; }
@keyframes cs-fly { 0% { transform: translate(-60px, 8px); } 50% { transform: translate(190px, -6px); }
  100% { transform: translate(440px, 4px); } }
.cs-fly { animation: cs-fly 16s linear infinite; }
@keyframes cs-flap { 0%, 100% { transform: scaleY(1); } 50% { transform: scaleY(.35); } }
.cs-flap { transform-box: fill-box; transform-origin: center;
  animation: cs-flap .55s ease-in-out infinite; }
@keyframes cs-spin { to { transform: rotate(360deg); } }
.cs-spin { transform-box: fill-box; transform-origin: center;
  animation: cs-spin 5s linear infinite; }
@keyframes cs-drift { 0% { transform: translateX(-26px); } 100% { transform: translateX(26px); } }
.cs-drift { animation: cs-drift 19s ease-in-out infinite alternate; }
@keyframes cs-twinkle { 0%, 100% { opacity: .15; } 50% { opacity: 1; } }
.cs-twinkle { animation: cs-twinkle 2.4s ease-in-out infinite; }
@keyframes cs-wave { 0%, 100% { transform: skewY(0deg); } 50% { transform: skewY(-9deg); } }
.cs-flag { transform-box: fill-box; transform-origin: 0 50%;
  animation: cs-wave 1.5s ease-in-out infinite; }
@keyframes cs-bob { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(1.6px); } }
.cs-bob { animation: cs-bob 3.2s ease-in-out infinite; }
@keyframes cs-ripple { 0% { transform: scale(.4); opacity: .8; } 100% { transform: scale(1.6); opacity: 0; } }
.cs-ripple { transform-box: fill-box; transform-origin: center;
  animation: cs-ripple 2.6s ease-out infinite; }
@keyframes cs-fall { 0% { transform: translate(0, -10px) rotate(0); opacity: 0; } 15% { opacity: 1; }
  100% { transform: translate(18px, 70px) rotate(220deg); opacity: 0; } }
.cs-fall { transform-box: fill-box; transform-origin: center;
  animation: cs-fall 5s ease-in infinite; }
@keyframes cs-step { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-1.2px); } }
.cs-walk { animation: cs-step .7s ease-in-out infinite; }
@keyframes cs-pop { 0% { transform: scale(.2); opacity: 0; } 100% { transform: scale(1); opacity: 1; } }
.cs-pop { transform-box: fill-box; transform-origin: 50% 100%; animation: cs-pop .7s ease-out both; }
@keyframes cs-buzz0 { 0%, 100% { transform: translate(0, 0); } 25% { transform: translate(26px, -10px); }
  50% { transform: translate(52px, 2px); } 75% { transform: translate(24px, 9px); } }
.cs-buzz0 { animation: cs-buzz0 7s ease-in-out infinite; }
@keyframes cs-buzz1 { 0%, 100% { transform: translate(0, 0); } 30% { transform: translate(-30px, -8px); }
  65% { transform: translate(-12px, 10px); } }
.cs-buzz1 { animation: cs-buzz1 6s ease-in-out infinite; }
.cs-frame[data-scene="plain"] { background: var(--soft); }
:root[data-theme="dark"] .cs-frame[data-scene="plain"] { filter: none; }
.cs-band .cs-svg { max-height: 300px; }
@media (prefers-reduced-motion: reduce) {
  .cs-svg *, .cs-svg { animation: none !important; transition: none !important; }
}
`;

/* ------------------------------------------------------------------ shared */

function CsSky({ id, top, bottom }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={bottom} />
        </linearGradient>
      </defs>
      <rect width="360" height="200" fill={`url(#${id}-sky)`} />
    </>
  );
}

function CsSun({ x, y, r = 14, glow = 1 }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r * 2.1} fill="#FFE7A3" opacity={0.25 * glow} />
      <circle cx={x} cy={y} r={r} fill="#FFD76A" opacity={0.65 + 0.35 * glow} />
    </g>
  );
}

function CsCloud({ x, y, s = 1, opacity = 0.9, drift = true }) {
  const body = (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={opacity}>
      <ellipse cx="0" cy="0" rx="20" ry="8" fill="#FFFFFF" />
      <ellipse cx="-10" cy="-4" rx="11" ry="8" fill="#FFFFFF" />
      <ellipse cx="9" cy="-6" rx="12" ry="9" fill="#FFFFFF" />
    </g>
  );
  return drift ? <g className="cs-drift">{body}</g> : body;
}

function CsBird({ x, y, s = 1, delay = 0, colour = "#3B3F45" }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="cs-fly" style={{ animationDelay: `${delay}s` }}>
        <g transform={`scale(${s})`}>
          <path className="cs-flap" d="M-6 0 Q-3 -4 0 0 Q3 -4 6 0" fill="none" stroke={colour}
            strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </g>
    </g>
  );
}

/* Davraz, after its long ridge and the snow on its top. */
function CsDavraz({ fill, snow, y = 96, scale = 1 }) {
  return (
    <g transform={`translate(0 ${y}) scale(1 ${scale})`}>
      <path d="M0 40 L52 14 L88 24 L132 -6 L168 12 L210 -2 L252 18 L300 6 L360 30 L360 70 L0 70Z"
        fill={fill} />
      {snow > 0 && (
        <path d="M118 2 L132 -6 L146 3 L138 1 L130 6 L124 1Z M200 3 L210 -2 L222 5 L212 3 L206 7Z"
          fill="#FFFFFF" opacity={snow} />
      )}
    </g>
  );
}

/* ------------------------------------------------------------- rose garden */

function CsRose({ x, y, open, colour, delay }) {
  const r = 2.2 + open * 3.2;
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="cs-pop" style={{ animationDelay: `${delay}s` }}>
        {open < 0.45 ? (
          <ellipse cx="0" cy="0" rx={r * 0.7} ry={r} fill={colour} />
        ) : (
          <>
            {[0, 72, 144, 216, 288].map((a) => (
              <ellipse key={a} cx="0" cy={-r * 0.55} rx={r * 0.62} ry={r * 0.72} fill={colour}
                transform={`rotate(${a})`} opacity=".92" />
            ))}
            <circle r={r * 0.42} fill={mixColour(colour, "#6B0F2A", 0.35)} />
          </>
        )}
      </g>
    </g>
  );
}

function CsBush({ x, base, grow, bloom, droop, index }) {
  const h = 14 + grow * 46;
  const leaves = Math.round(2 + grow * 7);
  const roses = Math.round(bloom * 5);
  const colours = ["#E0699A", "#F28DB6", "#C94C80", "#E77BA6", "#D45A8D"];
  return (
    <g transform={`translate(${x} ${base})`}>
      <g className="cs-sway" style={{ animationDelay: `${index * -0.7}s` }}>
        <path d={`M0 0 C-2 ${-h * 0.4} 3 ${-h * 0.7} 0 ${-h}`} stroke="#4E7C3A" strokeWidth="2.2"
          fill="none" strokeLinecap="round" />
        <path d={`M0 ${-h * 0.45} C-8 ${-h * 0.6} -10 ${-h * 0.75} -12 ${-h * 0.82}`}
          stroke="#4E7C3A" strokeWidth="1.6" fill="none" opacity={grow > 0.3 ? 1 : 0} />
        <path d={`M0 ${-h * 0.55} C8 ${-h * 0.68} 11 ${-h * 0.8} 13 ${-h * 0.9}`}
          stroke="#4E7C3A" strokeWidth="1.6" fill="none" opacity={grow > 0.45 ? 1 : 0} />
        {Array.from({ length: leaves }, (_, i) => {
          const t = (i + 1) / (leaves + 1);
          const side = i % 2 ? 1 : -1;
          const ly = -h * t;
          const angle = side * (38 + droop * 48);
          return (
            <ellipse key={i} cx={side * 4.5} cy={ly} rx="4.6" ry="2.1"
              fill={mixColour("#5E9C45", "#A69A4A", droop)}
              transform={`rotate(${angle} 0 ${ly})`} />
          );
        })}
        {Array.from({ length: roses }, (_, i) => {
          const spots = [[0, -h - 2], [-12, -h * 0.84], [13, -h * 0.92], [-5, -h * 0.66],
                         [7, -h * 0.74]];
          const [rx, ry] = spots[i];
          return <CsRose key={i} x={rx} y={ry} open={Math.min(1, bloom * 1.25 - i * 0.12)}
            colour={mixColour(colours[(i + index) % 5], "#9C7C86", droop * 0.6)}
            delay={0.08 * i} />;
        })}
      </g>
    </g>
  );
}

function CsRoseScene({ id, progress: p, pulse }) {
  const droop = p > 0 ? csClamp((0.35 - pulse) / 0.35) * (p < 1 ? 1 : 0.3) : 0;
  const bushes = 6;
  return (
    <>
      <CsSky id={id} top="#BFE0F2" bottom="#F7EBDD" />
      <CsSun x={300} y={38} glow={0.6 + 0.4 * p} />
      <CsCloud x={70} y={34} s={0.9} />
      <CsCloud x={210} y={22} s={0.7} opacity={0.8} />
      <CsDavraz fill="#A8BDD0" snow={0.9} y={84} />
      <path d="M0 136 Q90 124 180 132 T360 128 L360 200 L0 200Z" fill="#8DB86B" />
      <rect x="0" y="150" width="360" height="50" fill="#9B6A45" />
      {[160, 172, 186].map((y) => (
        <path key={y} d={`M0 ${y} Q180 ${y - 4} 360 ${y}`} stroke="#7F5536" strokeWidth="2"
          fill="none" opacity=".5" />
      ))}
      {Array.from({ length: bushes }, (_, i) => {
        const grow = csClamp(p * 1.4 - i * 0.04);
        const bloom = csClamp((p - 0.32 - i * 0.05) / 0.5);
        return <CsBush key={i} index={i} x={36 + i * 58} base={158} grow={grow} bloom={bloom}
          droop={droop} />;
      })}
      {pulse > 0.55 && p < 1 && (
        <g transform="translate(180 74)" data-rain>
          {Array.from({ length: 9 }, (_, k) => (
            <ellipse key={k} className="cs-rain" cx={-34 + k * 8.5} cy={4 + (k % 3) * 3}
              rx="1.1" ry="2.6" fill="#6FAEDF"
              style={{ animationDelay: `${csRand(k + 30) * 1.4}s` }} />
          ))}
          <CsCloud x={0} y={0} s={1.25} opacity={0.95} drift={false} />
        </g>
      )}
      {p >= 0.75 && [0, 1].map((k) => (
        <g key={k} transform={`translate(${60 + k * 170} ${70 + k * 14})`}>
          <g className="cs-fly" style={{ animationDuration: `${22 + k * 6}s`, animationDelay: `${-k * 7}s` }}>
            <circle r="2.4" fill="#F2C14E" />
            <ellipse className="cs-flap" cx="0" cy="-2.6" rx="3.4" ry="2" fill="#FFFFFF" opacity=".85" />
          </g>
        </g>
      ))}
      {p >= 1 && Array.from({ length: 9 }, (_, k) => (
        <ellipse key={k} className="cs-fall" cx={30 + csRand(k) * 300} cy={40 + csRand(k + 9) * 50}
          rx="2.2" ry="1.3" fill="#F28DB6" style={{ animationDelay: `${csRand(k + 3) * 5}s` }} />
      ))}
    </>
  );
}

/* --------------------------------------------------------------- clean sky */

function CsBuilding({ x, w, h, roof, panels, chimney, smoke, windows }) {
  const top = 168 - h;
  return (
    <g>
      <rect x={x} y={top} width={w} height={h} fill={roof} />
      {Array.from({ length: windows }, (_, i) => {
        const cols = Math.max(1, Math.floor(w / 12));
        const cx = x + 5 + (i % cols) * 12;
        const cy = top + 8 + Math.floor(i / cols) * 12;
        return cy < 160 ? <rect key={i} x={cx} y={cy} width="6" height="6" rx="1"
          fill="#F3E3A7" opacity=".8" /> : null;
      })}
      {panels > 0 && Array.from({ length: panels }, (_, i) => (
        <g key={i} className="cs-pop" style={{ animationDelay: `${i * 0.12}s` }}>
          <path d={`M${x + 5 + i * 10} ${top - 5} h8 l-2 4.5 h-8z`} fill="#2F5D8A"
            stroke="#9FC3E6" strokeWidth=".6" />
        </g>
      ))}
      {chimney && (
        <>
          <rect x={x + w - 10} y={top - 16} width="6" height="16" fill="#6E6A66" />
          {smoke > 0 && [0, 1, 2].map((k) => (
            <circle key={k} className="cs-puff" cx={x + w - 7} cy={top - 20} r={5 + k}
              fill="#6F6A64" opacity={0.7 * smoke}
              style={{ animationDelay: `${k * 1.3}s` }} />
          ))}
        </>
      )}
    </g>
  );
}

function CsTree({ x, y, s = 1, delay = 0 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="cs-pop" style={{ animationDelay: `${delay}s` }}>
        <rect x="-1.2" y="-6" width="2.4" height="8" fill="#6B4A2E" />
        <circle cx="0" cy="-11" r="7" fill="#4E8A43" />
        <circle cx="-4" cy="-8" r="5" fill="#5C9C4E" />
      </g>
    </g>
  );
}

function CsSkyScene({ id, progress: p, pulse }) {
  const back = p < 1 ? csClamp((0.35 - pulse) / 0.35) * 0.4 : 0;
  const clean = csClamp(p - back * 0.5);
  const haze = 0.6 * (1 - clean);
  const smoking = Math.ceil(3 * (1 - clean) - 0.01);
  const panels = clean > 0.25 ? Math.min(3, Math.ceil((clean - 0.25) / 0.2)) : 0;
  const trees = Math.round(clean * 10);
  const houses = [
    { x: 18, w: 46, h: 54 }, { x: 70, w: 34, h: 76 }, { x: 110, w: 52, h: 44 },
    { x: 170, w: 40, h: 88 }, { x: 216, w: 56, h: 52 }, { x: 278, w: 30, h: 68 },
    { x: 312, w: 40, h: 46 }];
  const chimneys = [1, 3, 5];
  return (
    <>
      <CsSky id={id} top={mixColour("#A39C8F", "#86C5EE", clean)}
        bottom={mixColour("#C9BFAE", "#E3F2FA", clean)} />
      <CsSun x={56} y={40} r={13} glow={clean} />
      {clean > 0.4 && <CsCloud x={250} y={36} s={0.8} opacity={0.9 * clean} />}
      <CsDavraz fill={mixColour("#9A968C", "#A9BED3", clean)} snow={0.5 + 0.5 * clean} y={92} />
      {clean > 0.5 && (
        <g transform="translate(330 104)" opacity={csClamp((clean - 0.5) * 3)}>
          <rect x="-1" y="0" width="2" height="34" fill="#E9EEF2" />
          <g className="cs-spin" style={{ transformBox: "view-box", transformOrigin: "0px 0px" }}>
            {[0, 120, 240].map((a) => (
              <rect key={a} x="-1" y="-16" width="2.2" height="16" rx="1" fill="#F4F7FA"
                transform={`rotate(${a})`} />
            ))}
          </g>
        </g>
      )}
      <rect x="0" y="166" width="360" height="34" fill={mixColour("#8C8A72", "#7FB069", clean)} />
      {houses.map((b, i) => (
        <CsBuilding key={i} {...b} roof={mixColour("#7D776F", "#C9C2B6", clean * 0.8)}
          windows={Math.floor((b.w / 12) * (b.h / 14))}
          panels={chimneys.includes(i) ? 0 : (i % 2 === 0 ? panels : Math.max(0, panels - 1))}
          chimney={chimneys.includes(i)}
          smoke={chimneys.indexOf(i) >= 0 && chimneys.indexOf(i) < smoking ? 1 : 0} />
      ))}
      {Array.from({ length: trees }, (_, i) => (
        <CsTree key={i} x={12 + i * 35 + csRand(i) * 8} y={178} s={0.8 + csRand(i + 4) * 0.4}
          delay={i * 0.05} />
      ))}
      <rect width="360" height="200" fill="#7A7268" opacity={haze} pointerEvents="none" />
      {clean > 0.7 && [0, 1, 2].map((k) => (
        <CsBird key={k} x={10} y={50 + k * 9} s={0.8 + k * 0.15} delay={-k * 4} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------- Eğirdir Lake */

function CsFish({ x, y, s, colour, delay, distance }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="cs-swim" style={{ animationDelay: `${delay}s`, "--d": `${distance}px` }}>
        <ellipse cx="0" cy="0" rx="7" ry="3.2" fill={colour} />
        <path d="M-6 0 L-11 -3.4 L-11 3.4Z" fill={colour} />
        <circle cx="4" cy="-0.8" r=".8" fill="#1E2A30" />
      </g>
    </g>
  );
}

function CsDuck({ x, y, delay }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="cs-bob" style={{ animationDelay: `${delay}s` }}>
        <ellipse cx="0" cy="0" rx="8" ry="4" fill="#F4F1EA" />
        <circle cx="6" cy="-4" r="3" fill="#F4F1EA" />
        <path d="M8.6 -4 L12 -3.2 L8.6 -2.6Z" fill="#F2A541" />
        <circle cx="6.8" cy="-4.6" r=".6" fill="#222" />
      </g>
    </g>
  );
}

function CsLakeScene({ id, progress: p, pulse }) {
  const hungry = p < 1 ? csClamp((0.35 - pulse) / 0.35) : 0;
  const clear = csClamp(p);
  const water = mixColour("#7C7A52", "#3E9FBC", clear);
  const deep = mixColour("#5F5D3D", "#2A7896", clear);
  const fish = Math.round(clear * 8);
  const ducks = clear > 0.45 ? Math.min(4, Math.ceil((clear - 0.45) / 0.14)) : 0;
  const fishColours = ["#E08A3C", "#D9C35B", "#C9593E", "#E3A85E"];
  return (
    <>
      <CsSky id={id} top="#BCDDF0" bottom="#F1F2EA" />
      <CsSun x={292} y={34} glow={0.5 + 0.5 * clear} />
      <CsCloud x={92} y={30} s={0.85} />
      <CsDavraz fill="#9DB4C8" snow={0.85} y={70} scale={1.15} />
      <path d="M0 118 Q60 104 120 112 T240 108 T360 114 L360 128 L0 128Z" fill="#7FA46A" />
      <defs>
        <linearGradient id={`${id}-water`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={water} />
          <stop offset="1" stopColor={deep} />
        </linearGradient>
      </defs>
      <rect x="0" y="124" width="360" height="76" fill={`url(#${id}-water)`} />
      {[136, 150, 168].map((y, k) => (
        <path key={y} d={`M${20 + k * 30} ${y} q12 -3 24 0 t24 0`} stroke="#FFFFFF"
          strokeWidth="1" fill="none" opacity={0.25 + 0.35 * clear} className="cs-drift"
          style={{ animationDuration: `${14 + k * 3}s` }} />
      ))}
      {clear < 0.6 && Array.from({ length: 14 }, (_, k) => (
        <circle key={k} cx={csRand(k) * 360} cy={130 + csRand(k + 20) * 66} r={1 + csRand(k + 7) * 1.4}
          fill="#4E4A2C" opacity={0.5 * (1 - clear / 0.6)} />
      ))}
      {clear > 0.5 && [[52, 140], [96, 158], [262, 146], [304, 166]].map(([x, y], k) => (
        <g key={k} className="cs-pop" style={{ animationDelay: `${k * 0.1}s` }}>
          <ellipse cx={x} cy={y} rx="9" ry="3" fill="#5D9A4C" />
          {k % 2 === 0 && <circle cx={x + 2} cy={y - 2} r="2.2" fill="#F5B8CF" />}
        </g>
      ))}
      {Array.from({ length: fish }, (_, k) => (
        <CsFish key={k} x={40 + csRand(k + 1) * 220} y={144 + csRand(k + 11) * 46}
          s={0.8 + csRand(k + 5) * 0.5} colour={fishColours[k % 4]} delay={-csRand(k) * 10}
          distance={30 + csRand(k + 2) * 50} />
      ))}
      {Array.from({ length: ducks }, (_, k) => (
        <CsDuck key={k} x={90 + k * 58} y={128 + (k % 2) * 6} delay={k * 0.6} />
      ))}
      {[8, 18, 342, 352].map((x, k) => (
        <g key={x} className="cs-sway" style={{ animationDelay: `${-k}s` }}>
          <path d={`M${x} 132 q-2 -18 1 -30`} stroke="#6E8F4E" strokeWidth="2" fill="none" />
          <ellipse cx={x + 0.6} cy={103} rx="1.8" ry="5" fill="#8A6B3E" />
        </g>
      ))}
      {pulse > 0.55 && clear < 1 && (
        <g transform="translate(180 120)">
          {[0, 1, 2, 3].map((k) => (
            <circle key={k} className="cs-drop" cx={-6 + k * 4} cy={-6} r="1.3" fill="#C9A45C"
              style={{ animationDelay: `${k * 0.35}s` }} />
          ))}
          <ellipse className="cs-ripple" cx="0" cy="12" rx="10" ry="3" fill="none"
            stroke="#FFFFFF" strokeWidth="1" />
        </g>
      )}
      {hungry > 0.2 && fish > 0 && (
        <g opacity={hungry}>
          {[0, 1, 2].map((k) => (
            <circle key={k} className="cs-ripple" cx={110 + k * 60} cy={132} r="4" fill="none"
              stroke="#FFFFFF" strokeWidth=".8" style={{ animationDelay: `${k * 0.8}s` }} />
          ))}
        </g>
      )}
      {clear >= 0.8 && [0, 1].map((k) => (
        <CsBird key={k} x={20} y={46 + k * 10} s={0.9} delay={-k * 6} colour="#41464D" />
      ))}
    </>
  );
}

/* ------------------------------------------------------------ Davraz summit */

const CS_TRAIL = [[24, 182], [96, 168], [64, 150], [142, 136], [108, 118], [176, 102],
               [150, 84], [206, 68], [188, 50], [232, 34]];

function csAlong(points, t) {
  const seg = points.slice(1).map((pt, i) => Math.hypot(pt[0] - points[i][0],
                                                        pt[1] - points[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = csClamp(t) * total;
  for (let i = 0; i < seg.length; i++) {
    if (left <= seg[i] || i === seg.length - 1) {
      const k = seg[i] ? Math.min(1, left / seg[i]) : 0;
      return [csLerp(points[i][0], points[i + 1][0], k), csLerp(points[i][1], points[i + 1][1], k)];
    }
    left -= seg[i];
  }
  return points[points.length - 1];
}

/* The trail as far as it has been walked. */
function csWalked(points, t) {
  const seg = points.slice(1).map((pt, i) => Math.hypot(pt[0] - points[i][0],
                                                        pt[1] - points[i][1]));
  const total = seg.reduce((a, b) => a + b, 0);
  let left = csClamp(t) * total;
  const out = [points[0]];
  for (let i = 0; i < seg.length && left > 0; i++) {
    if (left >= seg[i]) { out.push(points[i + 1]); left -= seg[i]; continue; }
    const k = left / seg[i];
    out.push([csLerp(points[i][0], points[i + 1][0], k), csLerp(points[i][1], points[i + 1][1], k)]);
    left = 0;
  }
  return out;
}

function CsSummitScene({ id, progress: p, pulse, team }) {
  const mist = p < 1 ? csClamp((0.35 - pulse) / 0.35) * 0.45 : 0;
  const [cx, cy] = csAlong(CS_TRAIL, p);
  const camps = [0.25, 0.5, 0.75];
  const walked = csWalked(CS_TRAIL, p);
  return (
    <>
      <CsSky id={id} top="#A9D3F0" bottom="#EEF4F6" />
      <CsSun x={312} y={40} glow={0.8} />
      <CsCloud x={70} y={40} s={0.8} />
      <CsCloud x={292} y={70} s={0.6} opacity={0.75} />
      <path d="M0 200 L0 150 L60 120 L120 96 L232 22 L300 82 L360 112 L360 200Z" fill="#7E95A9" />
      <path d="M232 22 L258 44 L248 42 L240 50 L230 41 L220 48 L212 40 L206 46 L198 42Z"
        fill="#FFFFFF" />
      <path d="M0 200 L0 172 L90 160 L200 176 L360 158 L360 200Z" fill="#6E9A5B" />
      <polyline points={CS_TRAIL.map((q) => q.join(",")).join(" ")} fill="none"
        stroke="#F1E3C6" strokeWidth="2.2" strokeDasharray="3 3" strokeLinecap="round" />
      {walked.length > 1 && (
        <polyline points={walked.map((q) => q.join(",")).join(" ")}
          fill="none" stroke="#F7C948" strokeWidth="2.6" strokeLinecap="round"
          strokeLinejoin="round" />
      )}
      {camps.map((c) => {
        const [x, y] = csAlong(CS_TRAIL, c);
        const reached = p >= c;
        return (
          <g key={c} transform={`translate(${x} ${y})`}>
            <path d="M-6 0 L0 -9 L6 0Z" fill={reached ? "#D9534F" : "#B8C4CC"} />
            <path d="M0 -9 L0 0" stroke="#7A2E2B" strokeWidth=".8" opacity={reached ? 1 : 0.4} />
          </g>
        );
      })}
      <g transform="translate(232 34)">
        <rect x="-0.8" y="-18" width="1.6" height="18" fill="#5B4636" />
        {p >= 1 && (
          <path className="cs-flag" d="M0.8 -18 L16 -14 L0.8 -10Z" fill="#E10613" />
        )}
      </g>
      <g transform={`translate(${cx} ${cy})`}>
        <g className={p < 1 ? "cs-walk" : undefined}>
          {(team ? [-5, 0, 5] : [0]).map((dx, k) => (
            <g key={k} transform={`translate(${dx} ${k % 2 ? 1 : 0})`}>
              <circle cx="0" cy="-9" r="2.2" fill="#2F3A44" />
              <path d="M0 -7 L0 -2 M0 -6 L-2.4 -3.6 M0 -6 L2.4 -3.6 M0 -2 L-2 1.6 M0 -2 L2 1.6"
                stroke="#2F3A44" strokeWidth="1.3" strokeLinecap="round" />
              <rect x="1.2" y="-7" width="2.4" height="3.4" rx=".6" fill="#E77B2F" />
            </g>
          ))}
        </g>
      </g>
      {p >= 1 && Array.from({ length: 7 }, (_, k) => (
        <circle key={k} className="cs-twinkle" cx={214 + csRand(k) * 40} cy={12 + csRand(k + 4) * 26}
          r={1 + csRand(k + 2)} fill="#FFE08A" style={{ animationDelay: `${csRand(k + 1) * 2}s` }} />
      ))}
      {mist > 0 && (
        <g opacity={mist}>
          <rect width="360" height="200" fill="#F2F4F5" opacity=".55" />
          <CsCloud x={150} y={110} s={2.2} opacity={0.9} />
          <CsCloud x={260} y={130} s={1.8} opacity={0.85} />
        </g>
      )}
    </>
  );
}

/* ----------------------------------------------------------- lavender field */

function CsLavender({ x, y, s, grow, bloom, fade, index }) {
  const spikes = 7;
  const h = 4 + grow * 12;
  const flower = mixColour(mixColour("#86A866", "#8C68C2", bloom), "#A89E90", fade * 0.75);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="cs-sway" style={{ animationDelay: `${index * -0.45}s`, animationDuration: "4.6s" }}>
        <ellipse cx="0" cy="0" rx={5 + grow * 4} ry={2.2 + grow * 1.8}
          fill={mixColour("#6E9452", "#A19D72", fade)} />
        {grow > 0.15 && Array.from({ length: spikes }, (_, k) => {
          const dx = (k - (spikes - 1) / 2) * 1.9;
          const lean = (k - (spikes - 1) / 2) * (5 + fade * 10);
          return (
            <g key={k} transform={`rotate(${lean} ${dx} 0)`}>
              <path d={`M${dx} 0 L${dx} ${-h}`} stroke="#6E9452" strokeWidth=".9" />
              {bloom > 0.04 && (
                <ellipse cx={dx} cy={-h - 1.4 - 1.7 * bloom} rx="1.35" ry={1.4 + 2.6 * bloom}
                  fill={flower} />
              )}
            </g>
          );
        })}
      </g>
    </g>
  );
}

/* A bee on one of two loops; `still` keeps it hovering by the hive. */
function CsBee({ x, y, s = 1, loop = 0, dur = 7, delay = 0, still = false }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className={still ? "cs-bob" : `cs-buzz${loop}`}
        style={{ animationDuration: `${still ? 1.8 : dur}s`, animationDelay: `${delay}s` }}>
        <g transform={`scale(${s})`}>
          <ellipse className="cs-flap" cx="-0.6" cy="-2.6" rx="2.2" ry="1.5" fill="#FFFFFF"
            opacity=".9" />
          <ellipse className="cs-flap" cx="1.3" cy="-2.4" rx="1.9" ry="1.3" fill="#FFFFFF"
            opacity=".75" style={{ animationDelay: ".14s" }} />
          <ellipse cx="0" cy="0" rx="3.4" ry="2.3" fill="#F2B632" />
          <path d="M-1.2 -2.1 L-1.2 2.1 M1 -2.2 L1 2.2" stroke="#3A2E1F" strokeWidth="1" />
          <circle cx="3.4" cy="-0.3" r="1.3" fill="#3A2E1F" />
        </g>
      </g>
    </g>
  );
}

function CsHive({ honey }) {
  return (
    <g transform="translate(306 116)">
      <rect x="0" y="40" width="3" height="18" fill="#6B4A2E" />
      <rect x="27" y="40" width="3" height="18" fill="#6B4A2E" />
      <rect x="-3" y="22" width="36" height="19" rx="1.5" fill="#E7BE75" stroke="#B4853F"
        strokeWidth=".8" />
      <rect x="-3" y="4" width="36" height="18" rx="1.5" fill="#EDC986" stroke="#B4853F"
        strokeWidth=".8" />
      <path d="M-7 4.5 L15 -6 L37 4.5Z" fill="#B85C38" />
      <rect x="6" y="9" width="18" height="9" rx="1.2" fill="#F7E9C8" stroke="#B4853F"
        strokeWidth=".6" />
      {honey > 0 && (
        <rect x="6.5" y={9.5 + 8 * (1 - honey)} width="17" height={8 * honey} rx="1"
          fill="#E9A21C" data-honey={honey.toFixed(2)} />
      )}
      <rect x="9" y="35" width="12" height="2.4" rx="1" fill="#5A3E22" />
    </g>
  );
}

const CS_ROWS = [
  { y: 136, s: 0.6, n: 14 }, { y: 148, s: 0.75, n: 12 }, { y: 162, s: 0.92, n: 10 },
  { y: 178, s: 1.1, n: 8 }, { y: 197, s: 1.32, n: 7 }];

function CsLavenderScene({ id, progress: p, pulse }) {
  const fade = p > 0 && p < 1 ? csClamp((0.35 - pulse) / 0.35) : 0;
  const green = csClamp(p * 1.6);
  const honey = csClamp((p - 0.6) / 0.4);
  const flying = p >= 0.45 ? Math.min(7, 1 + Math.round((p - 0.45) * 11)) : 0;
  const bees = fade > 0.5 ? 0 : flying;
  return (
    <>
      <CsSky id={id} top="#CFE4F2" bottom="#F5EEF6" />
      <CsSun x={58} y={36} glow={0.6 + 0.4 * p} />
      <CsCloud x={206} y={30} s={0.8} />
      <CsCloud x={300} y={50} s={0.6} opacity={0.8} />
      <path d="M0 112 Q60 92 120 104 T240 98 T360 106 L360 132 L0 132Z" fill="#B9C9AE" />
      <path d="M0 122 Q90 108 180 118 T360 114 L360 136 L0 136Z" fill="#A7BC98" />
      <rect x="0" y="128" width="360" height="72" fill={mixColour("#B3A47C", "#93AE70", green)} />
      {CS_ROWS.map((row) => (
        <path key={row.y} d={`M0 ${row.y + 2} Q150 ${row.y - 2} 300 ${row.y + 2}`}
          stroke="#7C6A4C" strokeWidth={0.8 + row.s} fill="none" opacity=".35" />
      ))}
      {CS_ROWS.map((row, r) => {
        const order = CS_ROWS.length - 1 - r;
        const grow = csClamp((p - order * 0.06) / 0.3);
        const bloom = csClamp((p - 0.42 - order * 0.03) / 0.3);
        return grow > 0 ? [bloom > 0.2 && (
          <path key={`haze-${r}`} d={`M8 ${row.y - 9 * row.s} L290 ${row.y - 9 * row.s}`}
            stroke={mixColour("#9A78CC", "#A89E90", fade * 0.75)} strokeLinecap="round"
            strokeWidth={7 * row.s} opacity={0.4 * bloom} />
        ), ...Array.from({ length: row.n }, (_, k) => (
          <CsLavender key={`${r}-${k}`} index={k + r} s={row.s} grow={grow} bloom={bloom}
            fade={fade} x={14 + k * (272 / (row.n - 1)) + (csRand(k + r * 13) - 0.5) * 6}
            y={row.y} />
        ))] : null;
      })}
      <CsHive honey={honey} />
      {bees === 0 && <CsBee x={321} y={148} s={0.9} still />}
      {Array.from({ length: bees }, (_, k) => (
        <CsBee key={k} x={40 + csRand(k + 40) * 220} y={118 + csRand(k + 50) * 34}
          s={0.85 + csRand(k + 60) * 0.35} loop={k % 2} dur={6 + csRand(k + 70) * 3}
          delay={-csRand(k + 80) * 8} />
      ))}
      {pulse > 0.55 && p > 0 && p < 1 && [0, 1, 2].map((k) => (
        <circle key={k} className="cs-twinkle" cx={70 + k * 70} cy={132 + (k % 2) * 10} r="1.6"
          fill="#FFFFFF" style={{ animationDelay: `${k * 0.6}s` }} />
      ))}
      {p >= 1 && Array.from({ length: 7 }, (_, k) => (
        <circle key={k} className="cs-twinkle" cx={292 + csRand(k + 5) * 56}
          cy={100 + csRand(k + 9) * 40} r={0.9 + csRand(k + 2) * 0.9} fill="#FFD76A"
          style={{ animationDelay: `${csRand(k + 1) * 2}s` }} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------ forest slope */

function CsPine({ x, y, s, colour, delay }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="cs-pop" style={{ animationDelay: `${delay}s` }}>
        <g className="cs-sway" style={{ animationDuration: "6.5s", animationDelay: `${-delay * 3}s` }}>
          <rect x="-1.1" y="-4" width="2.2" height="5" fill="#6B4A2E" />
          <path d="M0 -21 L7 -9 L3.6 -9 L8.6 -1.5 L-8.6 -1.5 L-3.6 -9 L-7 -9Z" fill={colour} />
        </g>
      </g>
    </g>
  );
}

function CsLeafTree({ x, y, s, colour, delay }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="cs-pop" style={{ animationDelay: `${delay}s` }}>
        <g className="cs-sway" style={{ animationDuration: "5.8s", animationDelay: `${-delay * 3}s` }}>
          <rect x="-1.1" y="-6" width="2.2" height="7" fill="#6B4A2E" />
          <circle cx="0" cy="-12" r="7" fill={colour} />
          <circle cx="-4" cy="-9" r="4.6" fill={mixColour(colour, "#FFFFFF", 0.12)} />
        </g>
      </g>
    </g>
  );
}

function CsSquirrel({ x, y, s = 1 }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="cs-bob">
        <path d="M-4 0 C-12 -2 -13 -12 -7 -14 C-3 -15 -2 -10 -5 -8 C-8 -6 -7 -2 -3 -1Z"
          fill="#A0602F" />
        <ellipse cx="0" cy="-3" rx="4" ry="3.2" fill="#B5703A" />
        <circle cx="3.6" cy="-6.4" r="2.3" fill="#B5703A" />
        <path d="M3.1 -8.4 L3.9 -10.3 L4.7 -8.3Z" fill="#8E5126" />
        <circle cx="4.6" cy="-6.8" r=".45" fill="#1E1E1E" />
      </g>
    </g>
  );
}

function CsPlanter({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="cs-walk">
        <circle cx="0" cy="-10" r="2.2" fill="#2F3A44" />
        <path d="M0 -8 L0 -3 M0 -7 L3 -5 M0 -7 L-2.5 -4.6 M0 -3 L-2 1 M0 -3 L2 1"
          stroke="#2F3A44" strokeWidth="1.3" strokeLinecap="round" />
        <path d="M3 -5 L6.4 0.8" stroke="#7A5A3A" strokeWidth="1.1" strokeLinecap="round" />
        <path d="M5.5 0.3 L7.8 -0.5 L8.3 2.2 L6.1 2.7Z" fill="#9AA3AB" />
      </g>
    </g>
  );
}

/* Where the slope's top edge runs, and the saplings' places below it. */
const csEdge = (x) => (x <= 220 ? 146 - (26 * x) / 220 : 120 - (22 * (x - 220)) / 140);
const CS_SLOTS = [
  ...[20, 64, 110, 156, 202, 248, 294, 340].map((x) => ({ x, dy: 10, s: 0.82 })),
  ...[40, 90, 140, 190, 240, 290, 336].map((x) => ({ x, dy: 28, s: 1.02 })),
  ...[18, 76, 134, 194, 252, 312].map((x) => ({ x, dy: 48, s: 1.25 })),
  ...[160, 222, 284, 344].map((x) => ({ x, dy: 72, s: 1.5 }))]
  .map((slot, i) => ({ ...slot, pine: i % 3 !== 1, i,
                       y: Math.min(197, csEdge(slot.x) + slot.dy + (csRand(i + 3) - 0.5) * 5) }));
/* The order the saplings go in, mixed so the slope fills evenly. */
const CS_PLANTED = [...CS_SLOTS].sort((a, b) => csRand(a.i + 21) - csRand(b.i + 21))
  .map((slot, k) => ({ ...slot, at: (k + 1) / CS_SLOTS.length * 0.8 }));

function CsForestScene({ id, progress: p, pulse }) {
  const thirst = p > 0 && p < 1 ? csClamp((0.35 - pulse) / 0.35) : 0;
  const green = csClamp(p * 1.15);
  const planted = CS_PLANTED.filter((t) => p >= t.at - 0.5 / CS_SLOTS.length);
  const newest = planted.length ? planted[planted.length - 1] : null;
  const pines = ["#3F7A45", "#4C8A4F", "#356B3D"];
  return (
    <>
      <CsSky id={id} top="#B6DAF0" bottom="#EEF5EC" />
      <CsSun x={300} y={34} glow={0.6 + 0.4 * p} />
      <CsCloud x={92} y={30} s={0.8} />
      <CsCloud x={196} y={22} s={0.6} opacity={0.8} />
      <path d="M0 104 Q50 84 100 96 Q150 80 200 94 Q260 78 320 92 L360 88 L360 132 L0 132Z"
        fill="#9FB4A6" />
      <path d="M0 116 Q60 106 110 112 Q170 104 240 110 L360 104 L360 152 L0 152Z" fill="#7E9F74" />
      <ellipse cx="118" cy="114" rx="40" ry="6.5" fill="#5DA9C9" />
      <path d="M96 114 q8 -1.6 16 0 M126 115 q8 -1.6 16 0" stroke="#E6F4FA" strokeWidth=".8"
        fill="none" className="cs-drift" style={{ animationDuration: "15s" }} />
      <path d="M0 200 L0 146 Q120 128 220 120 Q300 114 360 98 L360 200Z"
        fill={mixColour("#B49D78", "#86AE62", green * (1 - thirst * 0.35))} />
      {Array.from({ length: 16 }, (_, k) => {
        const x = 10 + k * 22 + csRand(k + 30) * 8;
        const y = csEdge(x) + 8 + csRand(k + 31) * 50;
        return <path key={k} d={`M${x} ${y} l1.4 -4 l1.4 4`} stroke="#6E8F4E" strokeWidth=".8"
          fill="none" opacity={0.3 + 0.5 * green} />;
      })}
      {[...planted].sort((a, b) => a.y - b.y).map((t) => {
        const grow = csClamp((p - t.at + 1 / CS_SLOTS.length) / 0.25);
        const size = t.s * (0.35 + 0.65 * grow);
        const colour = mixColour(t.pine ? pines[t.i % 3] : "#5C9C4E", "#B9A65E", thirst * 0.7);
        return t.pine
          ? <CsPine key={t.i} x={t.x} y={t.y} s={size} colour={colour} delay={0.05 * (t.i % 4)} />
          : <CsLeafTree key={t.i} x={t.x} y={t.y} s={size} colour={colour}
              delay={0.05 * (t.i % 4)} />;
      })}
      {p >= 0.65 && <CsSquirrel x={252} y={csEdge(252) + 46} s={1.05} />}
      {pulse > 0.55 && newest && p < 1 && <CsPlanter x={newest.x + 10} y={newest.y} />}
      {p >= 0.5 && [0, 1, 2].slice(0, p >= 0.8 ? 3 : 2).map((k) => (
        <CsBird key={k} x={16} y={48 + k * 10} s={0.85 + k * 0.1} delay={-k * 5} />
      ))}
      {p >= 1 && Array.from({ length: 7 }, (_, k) => (
        <ellipse key={k} className="cs-fall" cx={40 + csRand(k + 2) * 280}
          cy={70 + csRand(k + 12) * 40} rx="1.8" ry="1.1"
          fill={k % 2 ? "#8DBF5A" : "#E0B44A"} style={{ animationDelay: `${csRand(k + 7) * 5}s` }} />
      ))}
    </>
  );
}

/* ------------------------------------------------------------------- plain */

/* A plain contest: a ring that fills towards the goal, in the screen's own
   colours, with the contest's badge in its middle when it has one. Nothing
   in it moves. */
function CsPlainScene({ id, progress: p, lang, centre, centreDim }) {
  const r = 58;
  const round = 2 * Math.PI * r;
  const share = Math.round(p * 100);
  const text = lang === "en" ? `${share}%` : `%${share}`;
  return (
    <>
      <rect width="360" height="200" style={{ fill: "var(--soft)" }} />
      <circle cx="34" cy="26" r="74" style={{ fill: "var(--accent-soft)" }} />
      <circle cx="338" cy="196" r="88" style={{ fill: "var(--accent-soft)" }} />
      <g transform={`translate(180 ${centre ? 92 : 100})`}>
        <circle r={r} fill="none" strokeWidth="11" style={{ stroke: "var(--fill)" }} />
        {p > 0 && (
          <circle r={r} fill="none" strokeWidth="11" strokeLinecap="round"
            strokeDasharray={`${round * p} ${round}`} transform="rotate(-90)"
            style={{ stroke: "var(--accent)" }} data-ring={p.toFixed(3)} />
        )}
        {[0.25, 0.5, 0.75].map((q) => {
          const a = q * 2 * Math.PI - Math.PI / 2;
          return <circle key={q} cx={Math.cos(a) * r} cy={Math.sin(a) * r} r="2.4"
            style={{ fill: p >= q ? "var(--on-accent)" : "var(--line-strong)" }} />;
        })}
        {centre ? (
          <image href={centre} x="-38" y="-38" width="76" height="76" id={`${id}-badge`}
            style={centreDim ? { filter: "grayscale(1)", opacity: 0.45 } : undefined} />
        ) : (
          <text x="0" y="11" textAnchor="middle" fontSize="32" fontWeight="700"
            style={{ fill: "var(--text)" }}>{text}</text>
        )}
      </g>
      {centre && (
        <text x="180" y="186" textAnchor="middle" fontSize="15" fontWeight="700"
          style={{ fill: "var(--text)" }}>{text}</text>
      )}
    </>
  );
}

/* --------------------------------------------------------------- the scene */

const CS_DRAW = { rose: CsRoseScene, sky: CsSkyScene, lake: CsLakeScene, summit: CsSummitScene,
                  lavender: CsLavenderScene, forest: CsForestScene, plain: CsPlainScene };

/* `id` keeps one scene's gradients apart from another's on the same page.
   `label` is what a screen reader hears; the picture itself is decoration.
   A plain contest shows `centre`, the address of its badge's picture, in the
   middle of its ring, greyed while `centreDim`. */
export function ContestScene({ scene, progress = 0, pulse = 1, team = false, id = "cs",
                               label, style, className, lang = "tr", centre = null,
                               centreDim = false }) {
  const Draw = CS_DRAW[scene] ?? CsRoseScene;
  return (
    <div className={className ? `cs-frame ${className}` : "cs-frame"} style={style} data-scene={scene}
      data-progress={csClamp(progress).toFixed(3)}>
      <svg className="cs-svg" viewBox="0 0 360 200" role="img" aria-label={label}
        preserveAspectRatio="xMidYMid slice">
        <Draw id={id} progress={csClamp(progress)} pulse={csClamp(pulse)} team={team} lang={lang}
          centre={centre} centreDim={centreDim} />
      </svg>
    </div>
  );
}
