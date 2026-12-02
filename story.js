const LEVELS = ["N/A", "F", "E", "D", "C", "B", "A", "S"];
const EXP_THRESHOLDS = [10, 30, 60, 100, 150, 250, 400]; 

function getInitialPlayer() {
    return {
        hp: 100, maxHp: 100, mp: 50, maxMp: 50, stamina: 100, maxStamina: 100,
        gold: 0, inventory: [], achievements: [],
        proficiencies: {
            combat: { name: "格斗", level: 0, exp: 0 }, 
            scouting: { name: "侦察", level: 0, exp: 0 },
            spirit: { name: "灵力", level: 0, exp: 0 },
            summoning: { name: "召唤", level: 0, exp: 0 },
            shooting: { name: "射击", level: 0, exp: 0 }
        }
    };
}

let player = getInitialPlayer();

const story = {
    start: {
        text: "你在令人窒息的辐射尘中醒来。头痛欲裂，嘴里全是沙子。\n不知道该做些什么，总之，先起来看看？\n\n你发现自己躺在一个深坑垃圾堆里，旁边有一个散发着可疑绿光的破垃圾桶。为了防身，你决定搜刮一下。",
        bg: "1.jpg",
        choices: [
            { text: "翻开那个垃圾桶。", next: "trash_can" }
        ]
    },
    trash_can: {
        text: "你走向垃圾桶，飞起一脚踹开盖子。没有变异蟑螂，也没有发霉的披萨。\n在一堆废铁中，你摸到了两样不可思议的东西：\n\n1. 一包【太空零食·过期三百年的肉酱面】\n2. 一根泛着金属光泽的【金属球棒】\n\n你的双手被占满了，你感觉自己充满了决心。",
        bg: "2.jpg",
        onEnter: () => {
            if(!player.inventory.includes("过期太空零食")) {
                player.inventory.push("过期太空零食");
                player.inventory.push("金属球棒");
                unlockAchievement("规则就是用来打破的", "在废土垃圾桶里翻出了不属于这个时代的产物，并决定全部带走。");
                updateUI();
            }
        },
        choices: [
            { text: "带着神器走出垃圾堆。", next: "wasteland_walk" }
        ]
    },
    wasteland_walk: {
        text: "你顺着垃圾堆的缓坡爬了出去，正式踏上了这片土地。\n\n外面的世界比你想象的还要荒凉。天空是一种令人作呕的暗红色，像是一块凝固的血痂。四周散落着几十年前甚至上百年前的汽车残骸，它们被风沙侵蚀得只剩下骨架。一阵夹杂着铁锈和腐烂味道的狂风吹过，卷起地上的塑料袋，发出像幽灵一样的窸窣声。\n\n你紧了紧手里的球棒，继续在漫天黄沙中跋涉。\n\n突然，一阵刺耳的摩擦声从前方的废墟后传来。",
        bg: "3_environment.jpg",
        choices: [
            { text: "握紧球棒，上前查看。", next: "encounter_dog" }
        ]
    },
    encounter_dog: {
        text: "一只长着两个脑袋、手里还拿着一把生锈左轮手枪的【变异双头野狗】跳到了你的面前！\n\n它的左边脑袋正在流口水，右边的脑袋正在努力给左轮手枪上膛，但很明显它不怎么会用。它用枪指着你，两个脑袋的眼神里都充满了清澈的愚蠢和纯粹的恶意。",
        bg: "3.jpg",
        choices: [
            { text: "A. 抡起球棒跟它拼了！", next: "combat" },
            { text: "B. 尝试用太空零食收买它。（需要 召唤 F 级）", next: "talk", requireProf: "summoning" },
            { text: "C. 丢下零食，转身就跑。", next: "run" },
            { text: "D. 学狗叫，试图和它沟通。", next: "bark" }
        ]
    },
    bark: {
        text: "你深吸一口气，喉咙里发出一声极其滑稽的“大狗——”\n\n野狗的两个脑袋同时歪了一下，似乎没反应过来。你以为有戏，又连着叫了两声：“大狗大狗-————”\n\n下一秒，野狗的右脑袋因为觉得你是在挑衅，眼睛瞬间变得血红。它发出一声震耳欲聋的怒吼，直接朝你扑了过来。",
        bg: "4_angry.jpg",
        choices: [
            { text: "（无法逃避，硬着头皮上）", next: "death_dog" }
        ]
    },
    death_dog: {
        text: "",
        bg: "4_death.jpg",
        onEnter: () => {
            player.hp = 0;
            updateUI();
            unlockAchievement("大狗嚼嚼嚼", "你试图和一条想杀你的双头狗聊天，最终你变成了它的加餐。");
            callAIForDeath(); // 触发AI生成死亡文本
        },
        choices: [
            { text: "重新开始（读档）", next: "start", isDeath: true, action: () => { player = getInitialPlayer(); } }
        ]
    },
    combat: {
        text: "你大吼一声，挥舞着球棒冲了上去。\n经过一番惨烈的肉搏，你把它砸成了肉泥，但你的手臂也被它咬掉了一块肉。\n\n你在战斗中学会了如何更有效地使用钝器。",
        bg: "4.jpg",
        onEnter: () => { 
            player.hp -= 30; 
            player.gold += 5;
            addExp('combat', 15); 
            updateUI();
            showToast("HP -30 | 获得 5 金币"); 
        },
        choices: [{ text: "包扎伤口，继续前进", next: "end" }]
    },
    talk: {
        text: "你举起那包过期三百年的肉酱面，试图用废土方言跟它交流。\n双头狗似乎被这份来自旧时代的馈赠打动，它收下零食，把左轮手枪送给了你，并摇着尾巴离开了。\n\n你感觉自己对‘跨物种沟通’有了新的领悟。",
        bg: "4.jpg",
        onEnter: () => { 
            player.mp -= 20;
            player.gold += 10;
            player.inventory = player.inventory.filter(item => item !== "过期太空零食");
            player.inventory.push("生锈的左轮手枪");
            addExp('summoning', 20); 
            addExp('spirit', 10);    
            updateUI();
            showToast("MP -20 | 获得 10 金币 | 失去零食"); 
        },
        choices: [{ text: "带着手枪继续前进", next: "end" }]
    },
    run: {
        text: "你二话不说，把零食扔向它，转身以博尔特都望尘莫及的速度狂奔。\n你活下来了，但你失去了精神食粮。\n\n你感觉自己的逃生技巧越发纯熟。",
        bg: "4.jpg",
        onEnter: () => { 
            player.stamina -= 50;
            player.inventory = player.inventory.filter(item => item !== "过期太空零食");
            addExp('scouting', 15); 
            updateUI();
            showToast("体力 -50 | 丢失零食"); 
        },
        choices: [{ text: "喘口气，继续前进", next: "end" }]
    },
    end: {
        text: "不管怎样，你活下来了。\n废土的生存法则，你已经摸到了门槛。\n\n【第一章完】",
        bg: "4.jpg",
        choices: [{ text: "重新开始", next: "start", action: () => { player = getInitialPlayer(); } }]
    }
};