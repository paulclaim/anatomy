import type { OrganId } from "../lib/anatomy-data";
import type { Narration } from "../lib/narration";

export type ChildCare = {
  wonderQ: string;
  wonderA: string;
  habits: readonly [string, string, string];
};

export type ChildCareDictionary = Record<OrganId, ChildCare>;

const uiCopy = {
  zh: {
    lang: "zh",
    speechLang: "zh-CN",
    highlightsKicker: "5 岁小探险家",
    wonderTitle: "身体奇妙小问号",
    reminderTitle: "核心小提醒",
    readWonderLabel: "听听小问号",
    careKicker: "身体小卫士",
    careTitle: "保护好习惯",
    readHabitsLabel: "朗读好习惯",
  },
  en: {
    lang: "en",
    speechLang: "en-US",
    highlightsKicker: "Little Explorer Guide",
    wonderTitle: "Body Wonder Question",
    reminderTitle: "Key Reminder",
    readWonderLabel: "Listen to Q&A",
    careKicker: "Body Guardians",
    careTitle: "Healthy Daily Habits",
    readHabitsLabel: "Read Habits Aloud",
  },
} as const;

export type ChildCareUi = (typeof uiCopy)[keyof typeof uiCopy];

const content: { zh: ChildCareDictionary; en: ChildCareDictionary } = {
  zh: {
    heart: {
      wonderQ: "为什么跑步的时候，心脏会“咚咚咚”跳得飞快？",
      wonderA: "因为奔跑时腿部肌肉要使出好多力气，急着要新鲜氧气！心脏小水泵赶紧加快节奏，把带着氧气的血液快快送到全身帮你加油。",
      habits: [
        "每天出门跑跑跳跳，让心脏小水泵更强壮",
        "多喝白开水，少喝甜甜的碳酸饮料",
        "按时睡觉不熬夜，让心脏在夜里慢慢休息",
      ],
    },
    brain: {
      wonderQ: "为什么睡了一整晚好觉，早上学新本领会觉得脑瓜特别灵？",
      wonderA: "因为夜晚睡觉时，大脑指挥官并没有偷懒，它正忙着把你白天听到的故事和玩过的游戏整理好、放进记忆抽屉里呢！",
      habits: [
        "骑平衡车或滑板时戴好头盔，保护小脑袋",
        "保证充足的睡眠，让大脑整理白天的新记忆",
        "多听绘本故事、动手拼积木，帮脑细胞交朋友",
      ],
    },
    lungs: {
      wonderQ: "为什么冬天跑到屋外哈气时，嘴巴前面会冒出白呼呼的小雾气？",
      wonderA: "肺呼出来的气在胸口里暖暖的、带着水汽，一碰到外面冷冷的空气，就抱成一团变成小小水滴，像吐出了一朵迷你白云！",
      habits: [
        "去公园和小树林做深呼吸，吸进甜甜的新鲜空气",
        "远离汽车尾气和香烟烟雾，保护肺里的小树枝",
        "跟着家人一起玩吹泡泡、唱歌，锻炼肺活量",
      ],
    },
    liver: {
      wonderQ: "为什么吃进去的五颜六色食物，都要先经过肝脏这个小加工站？",
      wonderA: "肝脏就像一位细心的快递整理员，把小肠送来的营养分门别类打包好给全身用，还会把身体不需要的小杂质悄悄收走送出体外。",
      habits: [
        "蔬菜、肉蛋和水果都吃一点，不挑食让营养均衡",
        "生病吃药一定听医生和家人的话，不自己乱拿药",
        "早点睡觉不熬夜，让肝脏夜晚安静地做清洁",
      ],
    },
    kidneys: {
      wonderQ: "为什么喝了很多水之后会想去厕所，而且尿液有时候很清有时有点黄？",
      wonderA: "两个像小豆子一样的肾脏每天忙着过滤血液！如果身体水分够多，它就把多余的水排出去，尿液就会清清浅浅；喝水少了，尿液就会浓缩变黄提醒你快补水啦。",
      habits: [
        "玩耍流汗后记得及时小口喝温白开水",
        "感觉到想尿尿就马上去洗手间，不忍着憋尿",
        "少吃太咸的薯片和腌制零食，减轻小豆子的工作",
      ],
    },
    eyeball: {
      wonderQ: "为什么刚从亮堂堂的太阳底下走进黑黑的屋里，眼前一下子看不清？",
      wonderA: "太阳下很刺眼，眼睛里的黑瞳孔会自动缩成小圆点挡光；进到暗处后，虹膜小窗帘需要几秒钟慢慢拉开放大，让更多光走进来就能看清啦！",
      habits: [
        "看绘本或屏幕每二十分钟，就看看窗外绿树让眼睛放松",
        "不在摇晃的车里或光线昏暗的被窝里看书",
        "小手摸过玩具先洗干净，不用脏手揉眼睛",
      ],
    },
    intestine: {
      wonderQ: "早上啃掉的脆脆小苹果，最后是怎么变成便便离开肚子的呢？",
      wonderA: "苹果碎在胃里变成糊糊后，钻进弯弯长长的小肠，营养宝宝被吸收进血液；剩下的苹果纤维来到大肠，吸走多余水分，就揉成一条条好排出的便便啦！",
      habits: [
        "每天吃脆脆的蔬菜、水果和杂粮，帮便便顺畅旅行",
        "饭前便后把小手洗得香香的，不让坏细菌进肚子",
        "每天固定一个时间去蹲厕所，养成准时排便好习惯",
      ],
    },
    pancreas: {
      wonderQ: "为什么刚吃完一小块小蛋糕，胰腺小帮手马上就出来忙活了？",
      wonderA: "小蛋糕里的糖分进到血液后，胰腺就会派出叫“胰岛素”的小信使，像拿小钥匙一样帮细胞打开门，把糖变成让你奔跑玩耍的能量！",
      habits: [
        "糖果、甜蛋糕和甜饮料只当偶尔的小奖励，不过量吃",
        "多吃全麦面包、燕麦和蔬菜，让能量慢慢稳稳释放",
        "饭后多出去散步跑跳，用掉多余的甜蜜能量",
      ],
    },
    skin: {
      wonderQ: "为什么夏天顶着太阳追逐玩耍时，额头和手臂会冒出亮晶晶的汗珠？",
      wonderA: "当你跑得热呼呼的时候，皮肤下面的汗腺就会排出清凉的汗珠；汗水在风吹过时蒸发带走热量，就像身上自带了一台小空调！",
      habits: [
        "玩完沙子出完汗，用温水把皮肤洗干净",
        "大太阳出门戴遮阳帽、涂儿童防晒霜保护皮肤小卫衣",
        "不小心擦破皮时，用清水洗净贴上透气创可贴",
      ],
    },
    stomach: {
      wonderQ: "为什么肚子饿了的时候，肚皮里会发出“咕噜咕噜”的小声音？",
      wonderA: "就算胃里食物都送走了，肌肉墙壁还是会像小洗衣机一样照常轻轻揉动，推动里面剩下的空气和一点点胃液，碰在一起就唱起“咕噜咕噜”歌催你吃饭啦！",
      habits: [
        "吃饭时像小猫咪一样细嚼慢咽，把食物嚼碎碎再咽下去",
        "冰冰凉凉的雪糕和冷饮少吃一点，让胃保持暖呼呼",
        "三餐按时吃，不饿过头也不一下子撑到圆滚滚",
      ],
    },
    ear: {
      wonderQ: "为什么玩游戏原地转了好几圈停下来，还觉得房子一直在转、有点头晕？",
      wonderA: "因为内耳里藏着装满小水波的三个半圆小滑梯！你停下时，里面的小水波还在惯性摇晃，给大脑发去“还在转”的消息，等水波停稳就不晕啦！",
      habits: [
        "看动画片或戴耳机时把音量调柔和，让小耳蜗舒舒服服",
        "不用尖尖的挖耳勺或棉签往耳道深处捅，保护小鼓膜",
        "洗澡游泳耳朵进水时，歪歪头轻轻擦干外耳让水流出来",
      ],
    },
    bladder: {
      wonderQ: "为什么喝了水去睡觉，半夜身体还会轻轻叫醒我去洗手间？",
      wonderA: "膀胱这个弹性小水袋装到一半以上时，壁上的小哨兵神经就会给大脑发一封温和的“去洗手间”电报，提醒你醒来尿完再回来睡香香！",
      habits: [
        "有尿意立刻告诉大人去厕所，千万不要一直忍着憋尿",
        "睡前不要大口灌水，上床前记得再去一次洗手间",
        "每天换洗干净柔软的棉质小内裤，保持清爽卫生",
      ],
    },
    spleen: {
      wonderQ: "为什么大人说吃菠菜和肉能让血液更有力气，这和脾脏有什么关系？",
      wonderA: "脾脏就像血液的修理检查站，专门把跑累了的老红细胞拆解并把宝贵的铁元素留下来造新血，同时里面的免疫小卫士还能巡逻赶跑坏病菌。",
      habits: [
        "常吃瘦肉、鸡蛋黄和深绿蔬菜，给身体补充造血小铁块",
        "踢球疯玩时注意护好左边肚子，避免猛烈碰撞肋骨下方",
        "饭前洗手多喝水，帮血液里的免疫小卫士减负",
      ],
    },
    "spinal-cord": {
      wonderQ: "为什么手指刚碰一下烫烫的热水杯，还没来得及想就已经“嗖”地缩回来了？",
      wonderA: "这是脊髓为你按下的超级快速保护键！“好烫”的信号刚跑进脊髓，它不等上报大脑就已经立刻指挥手臂肌肉往回缩，一眨眼就保护好你的小手指啦！",
      habits: [
        "写字画画时小背挺直，不驼背也不歪着身子趴在桌上",
        "上下楼梯扶好扶手不推挤，护好背脊里的神经通道",
        "书包用双肩背带背在肩膀中间，不单肩吊着歪腰走",
      ],
    },
    thyroid: {
      wonderQ: "脖子前面那只小小蝴蝶腺，是怎么悄悄帮我长高高、保持暖呼呼的？",
      wonderA: "别看甲状腺小巧，它分泌的激素就像身体能量小旋钮！它能调整身体用能量和产热的速度，让你在冬天暖呼呼的，也陪着骨头一点点长大。",
      habits: [
        "吃一点紫菜、海带或家里做菜的加碘盐，给小蝴蝶准备原料",
        "每天吃好睡好心情棒棒，让身体发育节奏稳稳当当",
        "定期量量身高体重，开心记录自己又长高了多少",
      ],
    },
    gallbladder: {
      wonderQ: "为什么吃完香香的煎蛋或炸鸡时，肝脏下的小绿梨子就要挤出胆汁？",
      wonderA: "油腻腻的脂肪块一开始很难溶进水里，小绿梨子胆囊就会挤出浓缩的胆汁，像小肥皂泡泡一样把大油滴拆成小小粒，小肠就能轻松吸收掉啦！",
      habits: [
        "每天早上乖乖吃一顿温热的早餐，别让胆囊小仓库等太久",
        "油炸食物和奶油点心尝几口就好，留多点肚子吃清爽蔬果",
        "平时勤喝温水多吃瓜果蔬菜，帮助消化通道畅通",
      ],
    },
    skeleton: {
      wonderQ: "小宝宝刚出生时软绵绵的，为什么我现在能跑能跳、一年比一年更高呢？",
      wonderA: "因为骨头是会跟着你一起长大的活积木！骨头两头藏着柔软的生长小区域，把吃进去的钙和蛋白质变成新骨头，把身体撑得又直又高。",
      habits: [
        "每天喝牛奶、吃豆制品，再去太阳下玩一会儿补充钙和维生素 D",
        "轮滑、骑车时把头盔和护膝戴稳，保护正在长大的小骨头",
        "每天跳跳绳、摸摸高，伸展全身帮助骨骼棒棒生长",
      ],
    },
    muscles: {
      wonderQ: "为什么眨眼睛、露出大笑脸，还有把书包背上肩全都要靠肌肉来拉？",
      wonderA: "肌肉就像挂在骨头上的无数条弹力带，一条拉紧、对面那条就放松！不管是做个鬼脸还是甩开步子冲刺，全是这些力气小伙伴在轮流拔河合作呢。",
      habits: [
        "跑跳运动前先转转手腕脚踝热热身，提醒肌肉准备开工",
        "每顿饭吃些鸡蛋、鱼肉或豆腐，给肌肉小橡皮筋添足营养",
        "玩累了及时休息睡个大好觉，肌肉会在梦里变得更有力",
      ],
    },
  },
  en: {
    heart: {
      wonderQ: "Why does my heart go thump-thump so fast when I run?",
      wonderA: "When you run, your leg muscles work hard and ask for extra oxygen! Your heart pump speeds up right away to rush oxygen-rich blood all around your body.",
      habits: [
        "Run, jump, and play outside every day to keep your heart strong",
        "Choose plain water more often than sweet fizzy drinks",
        "Go to bed on time so your heart can enjoy a quiet rest at night",
      ],
    },
    brain: {
      wonderQ: "Why is it easier to learn new tricks after a good night’s sleep?",
      wonderA: "While you dream, your brain command center is tidying up everything you saw and heard during the day and tucking your memories safely away!",
      habits: [
        "Wear a snug helmet when riding a bike or scooter to guard your head",
        "Get plenty of sleep so your brain can sort out new memories",
        "Read picture books and build puzzles to help brain cells connect",
      ],
    },
    lungs: {
      wonderQ: "Why can I see little white puffs of mist when I breathe out in winter?",
      wonderA: "Air leaving your lungs is warm and cozy with tiny water droplets. When it meets chilly outdoor air, those droplets bunch together like a mini cloud!",
      habits: [
        "Take deep breaths in parks and leafy places for fresh air",
        "Stay away from smoky air and dusty places to keep airways clear",
        "Blow bubbles or sing songs to give your breathing muscles fun practice",
      ],
    },
    liver: {
      wonderQ: "Why do nutrients from my meals visit the liver processing station first?",
      wonderA: "Your liver works like a careful sorting helper—it packs up good nutrients for your body to use and tidies away things your body does not need.",
      habits: [
        "Eat colorful veggies, fruits, and proteins for balanced nutrition",
        "Only take medicines when a parent or doctor gives them to you",
        "Rest early at night so your liver has quiet time to recharge",
      ],
    },
    kidneys: {
      wonderQ: "Why do I need the toilet after drinking lots of water, and why does pee change color?",
      wonderA: "Your two bean-shaped kidneys filter blood all day! When you drink plenty of water, pee looks pale and clear; when you are thirsty, darker yellow pee reminds you to sip water.",
      habits: [
        "Sip plain water regularly, especially after running and sweating",
        "Use the bathroom as soon as you feel the urge instead of holding it",
        "Go easy on super-salty snacks so your kidneys stay comfortable",
      ],
    },
    eyeball: {
      wonderQ: "Why is it hard to see for a few seconds when I walk from bright sun into a dark room?",
      wonderA: "Out in bright sunlight, your pupil shrinks tiny to keep out extra glare. Inside a dim room, your iris slowly opens the window wider so more light can enter!",
      habits: [
        "Look out a window at something far away every 20 minutes of screen or book time",
        "Read in good steady light instead of a dark bed or bumpy car",
        "Wash your hands before touching near your eyes and try not to rub them",
      ],
    },
    intestine: {
      wonderQ: "How does a crunchy apple I eat for breakfast turn into poo later on?",
      wonderA: "After your stomach mushes it up, the small intestine collects the good nutrients for your body. Then the large intestine drinks back extra water and packs the leftover fiber into poo!",
      habits: [
        "Eat crunchy fruits, veggies, and whole grains to help poo move smoothly",
        "Wash your hands with soap before eating and after using the toilet",
        "Take unhurried toilet breaks around the same time each day",
      ],
    },
    pancreas: {
      wonderQ: "Why does my pancreas get busy right after I eat a sweet bite of cake?",
      wonderA: "Sweet treats put extra sugar into your blood, so your pancreas sends out insulin helpers like tiny keys that unlock your cells to turn that sugar into play energy!",
      habits: [
        "Enjoy sweet treats and juice only once in a while as small extras",
        "Choose whole grains and veggies so energy enters your blood gently",
        "Move and play actively every day to use your body’s energy well",
      ],
    },
    skin: {
      wonderQ: "Why do shiny little drops of sweat pop up on my skin when I play in the heat?",
      wonderA: "When your body warms up, tiny sweat glands under your skin release cool drops of water. As the breeze dries them, heat floats away—just like a built-in fan!",
      habits: [
        "Wash away sweat and playground dirt with warm water after active play",
        "Wear a sun hat and kid-safe sunscreen on bright sunny days",
        "Rinse small scrapes with clean water and cover them with a neat bandage",
      ],
    },
    stomach: {
      wonderQ: "Why does my tummy make funny gurgling noises when I get hungry?",
      wonderA: "Even when your stomach pouch is empty, its gentle muscles keep squeezing and swooshing air and digestive juices around—singing a gurgly reminder that it is snack time!",
      habits: [
        "Chew every bite slowly until it is mushy before swallowing",
        "Enjoy icy treats in small bites so your tummy stays warm and cozy",
        "Eat meals at steady times without skipping breakfast or stuffing too full",
      ],
    },
    ear: {
      wonderQ: "Why does the room still look like it is spinning right after I stop twirling around?",
      wonderA: "Inside your inner ear are three tiny fluid loops that sense motion! When you stop spinning, the fluid keeps sloshing for a moment until it settles back down.",
      habits: [
        "Keep music, cartoons, and headphones at a gentle, comfortable volume",
        "Never poke cotton swabs or pointy things deep inside your ear canal",
        "Tilt your head gently and dry your outer ear softly after swimming or baths",
      ],
    },
    bladder: {
      wonderQ: "Why does my body gently wake me up at night when I need to pee?",
      wonderA: "When your stretchy bladder pouch fills partway up, tiny stretch sensors send a polite wake-up note to your brain so you can use the toilet and go right back to sleep.",
      habits: [
        "Head to the bathroom as soon as you feel ready instead of holding pee",
        "Take small sips before bed and always try the toilet right before sleep",
        "Wear clean, breathable cotton underwear changed fresh every day",
      ],
    },
    spleen: {
      wonderQ: "How does my spleen help keep my blood healthy when I eat iron-rich foods like spinach and meat?",
      wonderA: "Your spleen works like a clever recycling check-point! It gently retires tired old red blood cells, saves their iron to build fresh ones, and helps immune cells spot germs.",
      habits: [
        "Eat iron-rich foods like beans, spinach, eggs, and lean meats",
        "Wear proper gear and play safely to protect the left side under your ribs",
        "Wash hands regularly and sleep well so your immune helpers stay ready",
      ],
    },
    "spinal-cord": {
      wonderQ: "Why does my hand pull away from a hot cup before I even have time to think “ouch”?",
      wonderA: "Your spinal cord runs a super-fast safety shortcut! The heat message zips straight to the spinal cord, which commands your arm muscles to pull back in a blink.",
      habits: [
        "Sit tall like a pine tree when drawing or reading instead of slouching",
        "Hold stair railings and avoid rough tumbles to keep your back safe",
        "Wear both backpack straps evenly on your shoulders instead of one side",
      ],
    },
    thyroid: {
      wonderQ: "How does the tiny butterfly gland in my neck help me grow tall and stay warm?",
      wonderA: "Even though it is small, your thyroid sends out hormone messengers like a gentle pace dial—helping your body use energy smoothly, stay cozy warm, and grow bit by bit.",
      habits: [
        "Enjoy balanced meals with foods containing trace iodine like fish, dairy, or iodized salt",
        "Keep a cheerful daily rhythm of active play and restful sleep",
        "Measure your height regularly and celebrate how tall you are growing",
      ],
    },
    gallbladder: {
      wonderQ: "Why does the little green pear pouch under my liver squeeze out bile after I eat butter or fried eggs?",
      wonderA: "Fats and oils do not mix with water on their own! Your gallbladder squeezes concentrated bile like tiny dish soap bubbles to break big oil drops into tiny bits your gut can absorb.",
      habits: [
        "Eat a warm breakfast every morning so stored bile flows steadily",
        "Keep greasy fried foods small and fill most of your plate with veggies and fruit",
        "Drink plenty of water during the day to keep digestion moving smoothly",
      ],
    },
    skeleton: {
      wonderQ: "If babies start out tiny and soft, how do my bones grow longer so I get taller every year?",
      wonderA: "Bones are living building blocks! Soft growing zones near the ends of long bones turn calcium and protein from your food into strong new bone as you grow.",
      habits: [
        "Drink milk or calcium-rich foods and enjoy safe outdoor sunshine for vitamin D",
        "Buckle on a helmet and pads when skating or biking to shield growing bones",
        "Jump, stretch, and climb every day to help your skeleton stay sturdy",
      ],
    },
    muscles: {
      wonderQ: "Why do smiling, blinking, and lifting my backpack all need muscles pulling like rubber bands?",
      wonderA: "Muscles attach across your bones in pairs—one team pulls tight while the partner relaxes! Even a giant grin uses over a dozen tiny face muscles working together.",
      habits: [
        "Warm up with gentle stretches and shoulder rolls before active sports",
        "Eat protein helpers like eggs, beans, fish, or yogurt to feed growing muscles",
        "Rest and sleep well after big playtime so muscles repair and grow stronger",
      ],
    },
  },
};

export function getChildCareUi(locale: string): ChildCareUi {
  return locale === "zh" ? uiCopy.zh : uiCopy.en;
}

export function getChildCare(locale: string, organId: OrganId): ChildCare {
  const dict = locale === "zh" ? content.zh : content.en;
  return dict[organId];
}

export function wonderNarration(locale: string, organName: string, care: ChildCare): Narration {
  const ui = getChildCareUi(locale);
  return {
    id: `child-wonder:${organName}`,
    kind: "lesson",
    lang: ui.speechLang,
    title: `${organName} · ${ui.wonderTitle}`,
    text: `${care.wonderQ} ${care.wonderA}`,
  };
}

export function habitsNarration(locale: string, organName: string, care: ChildCare): Narration {
  const ui = getChildCareUi(locale);
  const colon = ui.lang === "zh" ? "：" : " — ";
  const sep = ui.lang === "zh" ? "。" : ". ";
  const numbered = care.habits.map((habit, index) => `${index + 1}. ${habit}`).join(sep);
  return {
    id: `child-habits:${organName}`,
    kind: "lesson",
    lang: ui.speechLang,
    title: `${organName} · ${ui.careTitle}`,
    text: `${organName}${colon}${ui.careKicker} ${ui.careTitle}${sep}${numbered}`,
  };
}
