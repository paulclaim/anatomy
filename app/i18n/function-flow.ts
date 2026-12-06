import type { OrganId } from "../lib/anatomy-data";
import { getLocale, type LocaleCode } from "./config";

type Flow = readonly [string, string, string];

const flows = {
  en: {
    heart: ["The right heart pumps blood to the lungs", "Blood picks up oxygen in the lungs", "The left heart pumps blood to the body"],
    brain: ["Receive sensory signals", "Process information and plan a movement", "Send commands to the muscles"],
    lungs: ["Breathe air in", "Exchange oxygen and carbon dioxide in the alveoli", "Breathe carbon dioxide out"],
    liver: ["Receive nutrients from the gut", "Process nutrients and store some as glycogen", "Release glucose into the blood as needed"],
    kidneys: ["Filter water and small molecules", "Return needed water and substances to the blood", "Send excess water and waste out as urine"],
    eyeball: ["The cornea and lens focus light", "The retina turns light into signals", "The optic nerve carries signals to the brain"],
    intestine: ["Push and mix the contents", "The small intestine absorbs most nutrients", "The large intestine continues absorbing water"],
    pancreas: ["Food reaches the small intestine", "The pancreas sends enzymes through its duct", "The enzymes help break down food"],
    skin: ["Something touches the skin", "Touch receptors produce nerve signals", "The signals travel to the brain"],
    stomach: ["Food enters from the esophagus", "Acid and enzymes churn the meal into chyme", "The pylorus releases chyme into the duodenum"],
    ear: ["Outer ear funnels sound waves to the eardrum", "Tiny ossicles amplify vibrations to the inner ear", "Cochlear hair cells send signals to the brain"],
    bladder: ["Urine flows down both ureters", "The elastic bladder wall relaxes to store urine", "Muscles contract to release urine through the urethra"],
    spleen: ["Blood flows in via the splenic artery", "Red pulp clears aging red cells and recycles iron", "White pulp immune cells spot blood-borne germs"],
    "spinal-cord": ["Sensory nerves bring touch and heat signals into the spinal cord", "Ascending tracts relay messages up to the brain", "Motor tracts carry brain commands or trigger quick spinal reflexes"],
    thyroid: ["The pituitary releases TSH to cue the thyroid", "Thyroid follicles absorb iodine and build T3 and T4 hormones", "Hormones enter the blood to pace energy, warmth, and growth"],
    gallbladder: ["The liver makes bile that flows down hepatic ducts into the gallbladder", "The gallbladder stores and concentrates bile until a fatty meal arrives", "Smooth muscle contracts to squeeze bile through the bile duct into the gut"],
    skeleton: ["Rigid bones and cartilage form an internal frame protecting organs", "Joints act as hinges and pivots so limbs swing smoothly", "Red bone marrow continually builds new blood cells and platelets"],
    muscles: ["Nerve impulses trigger muscle fibers to slide and shorten", "Contracting muscles pull on tendons attached to bones across joints", "Steady muscle work keeps posture balanced and releases body heat"],
  },
  zh: {
    heart: ["右心把血液送往肺", "血液在肺部获得氧气", "左心把富氧血送往全身"],
    brain: ["接收感官信号", "整合信息并计划动作", "向肌肉发出运动指令"],
    lungs: ["吸入空气", "在肺泡交换氧气与二氧化碳", "呼出二氧化碳"],
    liver: ["接收来自肠道的营养", "处理营养并把部分葡萄糖储存为糖原", "按身体需要向血液释放葡萄糖"],
    kidneys: ["滤出水和小分子", "让需要的水分和物质回到血液", "剩下的水分和废物形成尿液"],
    eyeball: ["角膜和晶状体聚焦光线", "视网膜把光转变成信号", "视神经把信号传向大脑"],
    intestine: ["推进并混合食糜", "小肠吸收大部分营养", "大肠继续吸收水分"],
    pancreas: ["食物进入小肠", "胰腺经导管送出消化酶", "消化酶帮助分解食物"],
    skin: ["皮肤受到触碰", "触觉受体产生神经信号", "信号传到大脑"],
    stomach: ["食物经食管进入胃", "胃酸与消化酶把食物搅成食糜", "食糜经幽门分批进入十二指肠"],
    ear: ["外耳收集声波并振动鼓膜", "听小骨把振动放大传给内耳", "耳蜗把振动转为神经信号送往大脑"],
    bladder: ["尿液经左右输尿管流入膀胱", "膀胱壁平滑肌舒张以暂时储存尿液", "排尿时膀胱收缩并经尿道排出尿液"],
    spleen: ["血液经脾动脉流入脾脏", "红髓清除衰老红细胞并回收铁质", "白髓中的免疫细胞识别并应对病原体"],
    "spinal-cord": ["感觉神经把触觉与冷热信号传入脊髓", "上行神经束把信息一路接力送往大脑", "下行神经束传递运动指令，并在紧急时直接触发脊髓反射"],
    thyroid: ["脑垂体分泌促甲状腺激素向甲状腺发出调节信号", "甲状腺滤泡吸收碘元素并合成甲状腺激素", "激素随血液送往全身，调节代谢速度、体温与生长发育"],
    gallbladder: ["肝脏分泌的胆汁经肝管流入胆囊", "胆囊储存并浓缩胆汁等待进食油脂", "进餐后胆囊收缩，把胆汁经胆总管送入十二指肠助消化"],
    skeleton: ["坚固的骨骼与软骨搭起支架并护住重要脏器", "关节充当支点与合页，配合肌肉完成灵活运动", "红骨髓在骨腔内部持续生成新的红细胞和血小板"],
    muscles: ["运动神经脉冲到达肌纤维，触发肌丝滑动并收缩", "收缩的肌肉通过肌腱牵拉跨越关节的骨骼完成动作", "日常持续做功不仅稳住姿态，还会释放热量帮助保暖"],
  },
} satisfies Record<LocaleCode, Record<OrganId, Flow>>;

export function getFunctionFlow(locale: string, organ: OrganId): Flow {
  return flows[getLocale(locale).code][organ];
}
