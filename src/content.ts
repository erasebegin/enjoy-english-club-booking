export type AccordionItem = {
  title: string;
  body: string;
};

export type Benefit = {
  icon: "book" | "conversation" | "sprout";
  title: string;
  description: string;
};

export const benefits: Benefit[] = [
  {
    icon: "book",
    title: "故事浸润学习",
    description: "在情境中认识新单词。",
  },
  {
    icon: "conversation",
    title: "真实对话练习",
    description: "每节课都开口表达。",
  },
  {
    icon: "sprout",
    title: "按自己的节奏",
    description: "一步步建立自信。",
  },
];

export const classItems: AccordionItem[] = [
  {
    title: "绘本故事时间",
    body: "门后藏着什么呢？孩子观察图片寻找线索，听老师讲故事，再猜猜接下来会发生什么。",
  },
  {
    title: "生活英语",
    body: "我们把教室变成一家咖啡馆，孩子们轮流看菜单、点一份喜欢的点心，再一起核对账单。",
  },
  {
    title: "小小对话俱乐部",
    body: "想飞上天空，还是想在水下呼吸？孩子们选择自己的立场，说明理由，再向同伴提出一个追问。",
  },
];

export const faqItems: AccordionItem[] = [
  {
    title: "孩子零基础也可以开始吗？",
    body: "当然可以。我们从图片、动作和熟悉的物品开始。孩子可以先指一指图片，再试着说一个单词或一句简单的话。",
  },
  {
    title: "孩子比较害羞怎么办？",
    body: "我们会给孩子时间倾听和准备。比起在大家面前发言，先从两个答案中做选择，是更轻松的第一步。",
  },
  {
    title: "在家可以怎么练习？",
    body: "让孩子挑一本喜欢的英文绘本，和您一起读。遇到熟悉的句子，可以停下来，等孩子准备好后把句子说完。",
  },
];
