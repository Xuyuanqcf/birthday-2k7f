/*
 * 数据行格式：
 * [单词, 词性, 中文释义（以 | 分隔）, 基本变形, 教材例句, 例句翻译]
 *
 * 词表严格对应书后 Appendix I 中三个课程单元的 AWL 与 OFF LIST。
 * `reading` 的 A / B 分别对应短篇阅读与长篇阅读；例句依据教材原文整理。
 */
const RAW_SCOPE = {
  1: {
    topic: "Brands",
    readings: {
      A: {
        AWL: [
          ["alternative", "adj. / n.", "可供替代的；另一个可选的|替代方案；备选项", "复数 alternatives|副词 alternatively", "Sanyo is now reacting to this demand for a snob alternative to the Burberry products made in Europe.", "三洋正在回应这种需求：人们想要一种比欧洲制造的 Burberry 产品更能彰显身份的替代品。"],
          ["crucial", "adj.", "至关重要的；决定性的；关键的", "比较级 more crucial|最高级 most crucial", "For luxury goods, the role of the brand is crucial.", "对奢侈品而言，品牌的作用至关重要。"],
          ["financial", "adj.", "财政的；金融的；财务的", "名词 finance|副词 financially", "History shows that great financial centers confer significant global influence on their countries.", "历史表明，重要的金融中心会给所在国家带来显著的全球影响力。"],
          ["image", "n. / v.", "形象；印象；图像|联想；反映", "复数 images|过去式 imaged|现在分词 imaging", "People associate certain images or qualities with familiar brand names.", "人们会把某些形象或品质与熟悉的品牌名称联系起来。"],
          ["item", "n.", "物品；项目；条目", "复数 items|动词 itemize；过去式 itemized", "Quality fashion items may not always need to be produced in Italy.", "高品质时装未必一定要在意大利生产。"],
          ["label", "n. / v.", "标签；品牌标识|把……称为；贴标签", "复数 labels|过去式 labelled / labeled|现在分词 labelling / labeling", "Almost every fashion label outside the top super-luxury brands is manufacturing in Asia.", "几乎除最顶级奢侈品牌以外的每个时尚品牌都在亚洲生产。"],
          ["license", "n. / v.", "许可证；执照|授权；准许", "复数 licenses|过去式 licensed|现在分词 licensing", "Burberry has many Asian licensing arrangements.", "Burberry 在亚洲有许多授权安排。"],
          ["margin", "n.", "利润率；差额；页边空白", "复数 margins|形容词 marginal|副词 marginally", "Coach lifted all its gross margins by manufacturing solely in low-cost markets.", "Coach 仅通过在低成本市场生产，就提高了全部毛利率。"],
          ["react", "v.", "作出反应；回应；起化学反应", "第三人称 reacts|过去式 reacted|现在分词 reacting|名词 reaction", "Sanyo is now reacting to this demand for a snob alternative.", "三洋正在回应人们对“彰显身份的替代品”的需求。"],
          ["solely", "adv.", "仅仅；唯一地；完全地", "形容词 sole|副词 solely", "Coach manufactures solely in low-cost markets.", "Coach 仅在低成本市场进行生产。"],
        ],
        OFF: [
          ["cardinal", "adj. / n.", "最重要的；基本的|红衣主教；基数词", "复数 cardinals|比较级 more cardinal|最高级 most cardinal", "To damage the brand is a cardinal sin.", "损害品牌是一项重大过错。"],
          ["flagship", "n. / adj.", "旗舰；旗舰店|最重要的；代表性产品", "复数 flagships", "Burberry opened a flagship store in Tokyo's Ginza.", "Burberry 在东京银座开设了一家旗舰店。"],
          ["gross", "adj. / v.", "总的；毛利的；严重的|总收入为", "比较级 grosser|过去式 grossed|现在分词 grossing", "Coach lifted all its gross margins by manufacturing in low-cost markets.", "Coach 通过在低成本市场生产，提高了全部毛利率。"],
          ["import", "v. / n.", "进口；输入|进口商品；含义", "第三人称 imports|过去式 imported|现在分词 importing|名词 importer", "The store sells Burberry products imported from Europe.", "这家店销售从欧洲进口的 Burberry 产品。"],
          ["luxury", "n. / adj.", "奢侈；豪华|奢侈的；高端享受的", "复数 luxuries|形容词 luxurious", "Top luxury brands will continue to be seen as European.", "顶级奢侈品牌仍会被视为欧洲品牌。"],
          ["offshore", "adj. / adv. / v.", "海外的；离岸的|向海外地|把业务转移到海外", "第三人称 offshores|过去式 offshored|现在分词 offshoring", "Gucci will not move its production offshore.", "Gucci 不会把生产迁往海外。"],
          ["outsource", "v.", "外包；交由外部供应商完成", "第三人称 outsources|过去式 outsourced|现在分词 outsourcing", "Coach closed its last company-owned plant and outsourced all its products.", "Coach 关闭了最后一家自有工厂，并把全部产品生产外包。"],
          ["retail", "n. / adj. / v.", "零售；零售业|零售的|零售；以零售价出售", "过去式 retailed|现在分词 retailing|名词 retailer", "Almost half of Burberry's sales at retail value come from Asia.", "Burberry 按零售价计算的销售额中，近一半来自亚洲。"],
          ["snob", "n.", "势利的人；自命不凡者", "复数 snobs|形容词 snobbish|名词 snobbery", "Sanyo wants to offer a snob alternative to Burberry.", "三洋想提供一种可供追求身份感的人群选择的 Burberry 替代品。"],
        ],
      },
      B: {
        AWL: [
          ["assume", "v.", "假定；认为；承担", "第三人称 assumes|过去式 assumed|现在分词 assuming|名词 assumption", "If a car was made by GM, you assumed it was pretty good.", "如果一辆车由通用汽车制造，你就会认为它相当不错。"],
          ["beneficiary", "n.", "受益者；受益人；继承人", "复数 beneficiaries", "Upstarts are among the beneficiaries of heightened competition.", "新兴企业也是竞争加剧的受益者之一。"],
          ["cite", "v.", "引用；举例；提及", "第三人称 cites|过去式 cited|现在分词 citing|名词 citation", "Apple is usually cited as the world's most valuable brand.", "苹果通常被视为世界上最有价值的品牌。"],
          ["confer", "v.", "赋予；带来；商议", "第三人称 confers|过去式 conferred|现在分词 conferring", "Luxury goods confer status on their owners.", "奢侈品赋予其拥有者地位。"],
          ["device", "n.", "装置；设备；方法", "复数 devices", "Roku makes streaming entertainment devices.", "Roku 生产流媒体娱乐设备。"],
          ["established", "adj. / v.", "已确立的；成熟的；知名的|建立；确立", "原形 establish|第三人称 establishes|现在分词 establishing|名词 establishment", "For established brands, this is a nightmare.", "对成熟品牌而言，这无疑是一场噩梦。"],
          ["expand", "v.", "扩张；扩大；展开", "第三人称 expands|过去式 expanded|现在分词 expanding|名词 expansion", "Lululemon was expanding into new markets.", "Lululemon 当时正在向新市场扩张。"],
          ["indication", "n.", "迹象；指示；表明", "复数 indications|动词 indicate|形容词 indicative", "That is the clearest indication that the economic value of brands is waning.", "这最清楚地表明，品牌的经济价值正在减弱。"],
          ["instance", "n.", "例子；实例；情况", "复数 instances|常用短语 for instance", "Luxury travel, for instance, has been profoundly affected by TripAdvisor.", "例如，奢华旅游就受到 TripAdvisor 的深刻影响。"],
          ["investigate", "v.", "调查；研究；查明", "第三人称 investigates|过去式 investigated|现在分词 investigating|名词 investigation", "Consumers are more likely to investigate the real value of products.", "消费者更可能去调查产品的真实价值。"],
          ["major", "adj. / n. / v.", "主要的；重大的|专业；主修科目|主修", "复数 majors|过去式 majored|现在分词 majoring|名词 majority", "Consumers read reviews before making major purchases.", "消费者在进行重大购买前会阅读评价。"],
          ["purchase", "n. / v.", "购买；采购|购得物", "复数 purchases|过去式 purchased|现在分词 purchasing|名词 purchaser", "They read reviews before making major purchases.", "他们会在重大购买前阅读评价。"],
          ["reliable", "adj.", "可靠的；可信的；稳定可靠的", "比较级 more reliable|最高级 most reliable|名词 reliability", "It was hard to know whether a new product was reliable.", "人们很难判断一款新产品是否可靠。"],
          ["respondent", "n.", "受访者；回答者；答辩人", "复数 respondents|动词 respond|名词 response", "Respondents in a recent study said brand loyalty affected their shopping.", "近期一项研究中的受访者表示，品牌忠诚度会影响他们的购物方式。"],
          ["response", "n.", "回应；反应；答复", "复数 responses|动词 respond|形容词 responsive", "The rise of brands was a response to an information-poor environment.", "品牌的兴起是对信息匮乏环境的一种回应。"],
          ["retain", "v.", "保留；保持；留住", "第三人称 retains|过去式 retained|现在分词 retaining|名词 retention", "Brands retain value when association is integral to the experience.", "当品牌联想成为体验不可或缺的一部分时，品牌仍能保值。"],
          ["stable", "adj. / n.", "稳定的；稳固的|马厩；stable 组", "比较级 stabler / more stable|最高级 stablest / most stable|名词 stability", "For much of the twentieth century, consumer markets were stable.", "在二十世纪的大部分时间里，消费市场都很稳定。"],
        ],
        OFF: [
          ["accelerate", "v.", "加速；促进；加快发生", "第三人称 accelerates|过去式 accelerated|现在分词 accelerating|名词 acceleration", "Social media has accelerated the trend.", "社交媒体加速了这一趋势。"],
          ["asset", "n.", "资产；财富；有价值的人或事物", "复数 assets", "A company's brand is often called its most important asset.", "公司的品牌常被称为其最重要的资产。"],
          ["awe", "n. / v.", "敬畏；惊叹|使敬畏", "过去式 awed|现在分词 awing|形容词 awesome", "Experts were in awe of Lululemon's cult-like following.", "专家们对 Lululemon 近似狂热的追随者感到惊叹。"],
          ["consolation", "n.", "安慰；慰藉；起安慰作用的人或事", "复数 consolations|动词 console|形容词 consoling", "Lululemon had one consolation: make something really great.", "Lululemon 还有一点慰藉：做出真正出色的产品。"],
          ["fragile", "adj.", "脆弱的；易碎的；不稳固的", "比较级 more fragile|最高级 most fragile|名词 fragility", "Brands have never been more fragile.", "品牌从未像现在这样脆弱。"],
          ["myth", "n.", "迷思；错误观念；神话", "复数 myths|形容词 mythical", "Information overload is largely a myth.", "信息过载在很大程度上是一种迷思。"],
          ["overload", "n. / v.", "过载；过多负担|使超负荷", "过去式 overloaded|现在分词 overloading", "Consumers face information overload in the digital age.", "数字时代的消费者面临信息过载。"],
          ["overwhelm", "v.", "使不堪重负；淹没；使不知所措", "第三人称 overwhelms|过去式 overwhelmed|现在分词 overwhelming|形容词 overwhelming", "Consumers are often overwhelmed with information.", "消费者常常被信息淹没。"],
          ["plummet", "v.", "暴跌；骤降；垂直落下", "第三人称 plummets|过去式 plummeted|现在分词 plummeting", "The percentage of brand-loyal car buyers has plummeted.", "忠于品牌的汽车买家比例已经暴跌。"],
          ["premium", "n. / adj.", "溢价；额外费用|优质的；高端的", "复数 premiums", "The price premium a recognized brand can charge has shrunk.", "知名品牌能够收取的价格溢价已经缩小。"],
          ["profoundly", "adv.", "深刻地；极大地；深奥地", "形容词 profound|名词 profundity", "Luxury travel has been profoundly affected by sites like TripAdvisor.", "奢华旅游受到 TripAdvisor 这类网站的深刻影响。"],
          ["shrink", "v.", "缩小；收缩；减少", "第三人称 shrinks|过去式 shrank|过去分词 shrunk|现在分词 shrinking|名词 shrinkage", "The price premium a recognized brand can charge has shrunk.", "知名品牌能够收取的价格溢价已经缩小。"],
          ["thrive", "v.", "兴旺；繁荣；茁壮成长", "第三人称 thrives|过去式 thrived|现在分词 thriving", "Roku has thrived even while competing with Apple.", "Roku 即使在苹果的竞争下仍然蓬勃发展。"],
          ["transformative", "adj.", "具有变革意义的；带来根本改变的", "动词 transform|名词 transformation|过去式 transformed", "The information deluge is transformative for luxury travel.", "信息洪流给奢华旅游带来了根本性改变。"],
          ["twilight", "n. / adj.", "暮光；黄昏；衰落期|暮色的", "复数 twilights|形容词 twilit", "Twilight of the Brands suggests that the old era of brand power may be fading.", "《品牌的黄昏》这一标题表明，品牌权力的旧时代可能正在消退。"],
          ["wane", "v. / n.", "减弱；衰退；变小|衰退", "第三人称 wanes|过去式 waned|现在分词 waning", "The economic value of brands is waning.", "品牌的经济价值正在减弱。"],
        ],
      },
    },
  },
  3: {
    topic: "Competition",
    readings: {
      A: {
        AWL: [
          ["inherently", "adv.", "固有地；本质上；内在地", "形容词 inherent|名词 inherence", "As an inherently competitive species, we are tempted to think of business as war.", "作为一种本质上具有竞争性的物种，我们很容易把商业看成战争。"],
          ["military", "adj. / n.", "军事的；军队的|军队；军方", "复数 militaries|副词 militarily", "Military metaphors are used everywhere in business.", "军事隐喻在商业中被广泛使用。"],
          ["option", "n.", "选择；选项；选修课", "复数 options|形容词 optional|副词 optionally", "With so many options laid out, prospective students often get confused.", "面对这么多选项，未来的学生常常会感到困惑。"],
          ["perceive", "v.", "察觉；理解；把……视为", "第三人称 perceives|过去式 perceived|现在分词 perceiving|名词 perception", "Companies try to enhance customer-perceived benefits.", "企业努力提升顾客所感知到的利益。"],
          ["sum", "n. / v.", "金额；总和；概要|合计；总结", "复数 sums|过去式 summed|现在分词 summing", "War is mostly a zero-sum game, and business is mostly not.", "战争多半是零和博弈，而商业通常不是。"],
          ["target", "n. / v.", "目标；对象|以……为目标；瞄准", "复数 targets|过去式 targeted|现在分词 targeting", "Companies increasingly use targeted online marketing.", "企业越来越多地使用定向网络营销。"],
          ["traditional", "adj.", "传统的；惯例的；传统风格的", "名词 tradition|副词 traditionally", "Traditional competition is not always the best route to growth.", "传统竞争未必是增长的最佳路径。"],
          ["version", "n.", "版本；说法；改编形式", "复数 versions|动词 version", "IELTS has two versions: Academic and General Training.", "雅思有两个版本：学术类和培训类。"],
          ["whereas", "conj.", "然而；相比之下；鉴于", "用于连接两个对照分句", "Whereas IELTS has two versions, PTE has three.", "雅思有两个版本，而 PTE 有三个版本。"],
        ],
        OFF: [
          ["formidable", "adj.", "强大的；令人生畏的；难对付的", "比较级 more formidable|最高级 most formidable|副词 formidably", "New entrants face formidable incumbents with decades of experience.", "新进入者面对的是拥有数十年经验的强大在位企业。"],
          ["frenzy", "n.", "狂热；疯狂；一阵忙乱", "复数 frenzies|形容词 frenzied", "Product-feature frenzy can lead companies away from customer value.", "对产品功能的狂热可能使企业偏离顾客价值。"],
          ["incumbent", "n. / adj.", "在位者；现任者|现有的；在职的", "复数 incumbents|名词 incumbency", "JetBlue entered a market with formidable incumbents.", "捷蓝航空进入了由强大在位企业占据的市场。"],
          ["indulgent", "adj.", "放纵的；纵容的；让人尽情享受的", "比较级 more indulgent|最高级 most indulgent|名词 indulgence", "The airline offered multiple indulgent food options.", "这家航空公司提供多种令人尽情享受的餐食选择。"],
          ["mainstream", "n. / adj.", "主流；主流群体|主流的；大众化的", "复数 mainstreams|过去式 mainstreamed|现在分词 mainstreaming", "The brand appealed to mainstream preferences for Western luxury goods.", "这个品牌迎合了主流群体对西方奢侈品的偏好。"],
          ["metaphor", "n.", "隐喻；比喻；象征", "复数 metaphors|形容词 metaphorical|副词 metaphorically", "Military metaphors appear everywhere in business language.", "军事隐喻在商业语言中随处可见。"],
          ["proposition", "n.", "主张；提案；价值主张；命题", "复数 propositions|动词 propose|名词 proposal", "Understanding competitors' value propositions can generate new ideas.", "理解竞争者的价值主张可以带来新思路。"],
          ["rally", "v. / n.", "召集；团结；重新振作|集会；反弹", "第三人称 rallies|过去式 rallied|现在分词 rallying", "There are motivational benefits to rallying around a shared goal.", "围绕共同目标团结起来会产生激励作用。"],
          ["slice", "n. / v.", "份额；薄片|切开；大幅削减", "复数 slices|过去式 sliced|现在分词 slicing", "Expanding the market gave the company a bigger slice of the pie.", "扩大市场使这家公司分到了更大的一块蛋糕。"],
          ["spur", "v. / n.", "促使；激励；刺激|刺激物；马刺", "第三人称 spurs|过去式 spurred|现在分词 spurring", "Successful strategies spur organizations to create better products.", "成功的战略会促使组织创造更好的产品。"],
          ["predatory", "adj.", "掠夺性的；捕食性的；损人利己的", "名词 predator|名词 predation", "Predatory pricing can hurt competitors without growing the market.", "掠夺性定价可能伤害竞争者，却无法扩大市场。"],
          ["upholstery", "n.", "家具软包；室内装饰织物；座椅内饰", "动词 upholster|名词 upholsterer", "The airline offered comfortable leather upholstery with more legroom.", "这家航空公司提供舒适的皮革座椅和更大的腿部空间。"],
        ],
      },
      B: {
        AWL: [
          ["automated", "adj. / v.", "自动化的；由机器完成的|使自动化", "原形 automate|名词 automation|第三人称 automates", "PTE uses automated speech and writing scoring.", "PTE 使用自动化的口语和写作评分。"],
          ["component", "n. / adj.", "组成部分；部件|组成的；成分的", "复数 components", "Porter broke the value chain into its component parts.", "波特把价值链拆解成各个组成部分。"],
          ["compound", "v. / n. / adj.", "使加重；混合|化合物；复合词|复合的", "第三人称 compounds|过去式 compounded|现在分词 compounding", "Even a small advantage, compounded over time, can be decisive.", "即使是很小的优势，随着时间不断累积，也可能起决定作用。"],
          ["differentiation", "n.", "差异化；区别；分化", "复数 differentiations|动词 differentiate|形容词 different", "Design creates new points of differentiation.", "设计创造了新的差异化卖点。"],
          ["distinct", "adj.", "不同的；清楚的；独特的", "比较级 more distinct|最高级 most distinct|名词 distinction|副词 distinctly", "Consumers want a personal identity distinct from mass materialistic choices.", "消费者想要一种区别于大众物质化选择的个人身份。"],
          ["incentive", "n.", "激励；动机；奖励措施", "复数 incentives|形容词 incentivized", "Pay for performance is a strong employee incentive.", "绩效薪酬是一种强有力的员工激励。"],
          ["integrate", "v.", "整合；使一体化；融入", "第三人称 integrates|过去式 integrated|现在分词 integrating|名词 integration", "Highly specialized areas often cannot integrate with each other.", "高度专业化的领域往往无法彼此整合。"],
          ["intelligence", "n.", "智能；智力；情报", "形容词 intelligent|副词 intelligently", "Machine intelligence is quickly replacing human cognitive power.", "机器智能正在迅速替代人的认知能力。"],
          ["isolation", "n.", "孤立；隔离；单独状态", "动词 isolate|形容词 isolated", "You cannot strengthen the whole by improving every part in isolation.", "仅靠分别改善每个部分，无法增强整体。"],
          ["radical", "adj. / n.", "根本的；激进的；彻底的|激进分子", "比较级 more radical|最高级 most radical|副词 radically", "There has been a radical shift toward design as a driver of value.", "价值驱动力已经向设计发生了根本性转变。"],
          ["reinforce", "v.", "强化；加强；巩固", "第三人称 reinforces|过去式 reinforced|现在分词 reinforcing|名词 reinforcement", "A huge barrier to entry reinforced competitive advantage.", "巨大的进入壁垒强化了竞争优势。"],
          ["shift", "v. / n.", "转移；改变；换挡|转变；轮班", "第三人称 shifts|过去式 shifted|现在分词 shifting", "There has been a shift in consumers' mindset.", "消费者的思维方式已经发生转变。"],
          ["vision", "n. / v.", "愿景；视野；洞察|设想；想象", "复数 visions|过去式 visioned|现在分词 visioning", "Porter's vision centered on value-chain components.", "波特的构想以价值链的各个组成部分为核心。"],
        ],
        OFF: [
          ["agility", "n.", "敏捷；灵活；机敏", "形容词 agile|副词 agilely", "Today, agility often trumps strategy.", "如今，敏捷往往比战略更重要。"],
          ["assertiveness", "n.", "果断；自信；坚定表达", "形容词 assertive|副词 assertively|动词 assert", "The old economy prized assertiveness; the social economy values empathy.", "旧经济看重果断自信，社交经济则重视共情。"],
          ["barrier", "n.", "障碍；壁垒；屏障", "复数 barriers", "Massive capital spending created a huge barrier to entry.", "巨额资本投入形成了巨大的进入壁垒。"],
          ["blur", "v. / n.", "使模糊；难以区分|模糊的事物", "第三人称 blurs|过去式 blurred|现在分词 blurring", "Globalization has helped blur the lines of old boundaries.", "全球化模糊了旧有边界的界线。"],
          ["cognitive", "adj.", "认知的；认识的；思维的", "名词 cognition|副词 cognitively", "Machine intelligence is replacing human cognitive power.", "机器智能正在替代人的认知能力。"],
          ["collaborate", "v.", "合作；协作；共同工作", "第三人称 collaborates|过去式 collaborated|现在分词 collaborating|名词 collaboration", "The ability to collaborate is becoming a competitive advantage.", "合作能力正在成为一种竞争优势。"],
          ["cumulative", "adj.", "累积的；渐增的；累计的", "名词 accumulation|动词 accumulate|副词 cumulatively", "The optimization process had a cumulative effect.", "优化过程产生了累积效应。"],
          ["disparate", "adj.", "迥然不同的；彼此分散的", "副词 disparately|名词 disparateness", "Porter separated disparate parts of the value chain.", "波特把价值链中彼此不同的部分分割开来。"],
          ["exponentially", "adv.", "以指数方式；急剧地", "形容词 exponential|名词 exponent", "Complexity is increasing exponentially.", "复杂度正在呈指数级增长。"],
          ["interface", "v. / n.", "与……交互；连接|界面；接口", "复数 interfaces|过去式 interfaced|现在分词 interfacing", "Design shapes how products interface with users.", "设计决定产品如何与用户交互。"],
          ["nudge", "v. / n.", "轻推；温和引导|轻推；助推", "第三人称 nudges|过去式 nudged|现在分词 nudging", "It is not clear how best to nudge people toward healthy habits.", "目前尚不清楚如何最有效地引导人们养成健康习惯。"],
          ["optimize", "v.", "优化；使最优；充分利用", "第三人称 optimizes|过去式 optimized|现在分词 optimizing|名词 optimization", "Porter advised optimizing each part of the value chain.", "波特主张优化价值链的每个部分。"],
          ["outperform", "v.", "表现优于；胜过；超过", "第三人称 outperforms|过去式 outperformed|现在分词 outperforming|名词 outperformance", "A firm could consistently outperform its competitors.", "企业可以持续胜过竞争者。"],
          ["premise", "n. / v.", "前提；假设|以……为前提", "复数 premises|过去式 premised|现在分词 premising", "The premise was that optimizing every part could increase the whole.", "其前提是：优化每个部分就能提升整体。"],
          ["transient", "adj. / n.", "短暂的；临时的|瞬变现象", "复数 transients|名词 transience", "Firms may need to seek transient advantage rather than permanent advantage.", "企业可能需要追求短暂优势，而非永久优势。"],
          ["untenable", "adj.", "站不住脚的；无法维持的", "名词 untenability|副词 untenably", "The reductionist approach has become untenable.", "这种还原论做法已经站不住脚。"],
        ],
      },
    },
  },
  6: {
    topic: "Globalization",
    readings: {
      A: {
        AWL: [
          ["authority", "n.", "权威；权力；当局", "复数 authorities|动词 authorize|形容词 authoritative", "Modern bureaucracy depended on the legal-rational authority of the rule of law.", "现代官僚制依赖法治所赋予的法定—理性权威。"],
          ["consistent", "adj.", "一致的；持续的；稳定的", "名词 consistency|副词 consistently", "McDonaldization produces consistent outputs of identical products or experiences.", "麦当劳化会稳定产出相同产品或相同体验。"],
          ["deny", "v.", "否认；拒绝给予；剥夺", "第三人称 denies|过去式 denied|现在分词 denying|名词 denial", "Standardized systems may deny people basic cultural choices.", "标准化体系可能剥夺人们基本的文化选择。"],
          ["dominance", "n.", "支配地位；优势；主导", "动词 dominate|形容词 dominant|副词 dominantly", "The dominance of standardized systems can reduce local difference.", "标准化体系的主导地位可能削弱地方差异。"],
          ["eliminate", "v.", "消除；淘汰；排除", "第三人称 eliminates|过去式 eliminated|现在分词 eliminating|名词 elimination", "McDonaldization eliminated the need for many skilled workers.", "麦当劳化消除了对许多熟练工人的需求。"],
          ["encounter", "v. / n.", "遇到；遭遇|相遇；遭遇", "第三人称 encounters|过去式 encountered|现在分词 encountering", "Established brands encounter new challenges online.", "成熟品牌在网络环境中会遇到新的挑战。"],
          ["evaluation", "n.", "评价；评估；判断", "复数 evaluations|动词 evaluate|形容词 evaluative", "Calculability favors measurable objectives over qualitative evaluation.", "可计算性偏好可量化目标，而不是定性评价。"],
          ["hierarchical", "adj.", "等级制的；分层的；层级化的", "名词 hierarchy|副词 hierarchically", "Bureaucracy was defined by hierarchical roles.", "官僚制的特征之一是存在层级化角色。"],
          ["identical", "adj.", "完全相同的；同一的；一致的", "名词 identity|副词 identically", "Predictability produces identical or near-identical products.", "可预测性会带来完全相同或几乎相同的产品。"],
          ["rationality", "n.", "理性；合理性；理性思维", "形容词 rational|副词 rationally|动词 rationalize", "Scientific rationality helped produce modern bureaucracy.", "科学理性推动了现代官僚制的形成。"],
          ["rigid", "adj.", "僵硬的；严格的；缺乏灵活性的", "比较级 more rigid|最高级 most rigid|名词 rigidity|副词 rigidly", "Rigid adherence to rules can make an experience impersonal.", "僵化遵守规则会使体验缺乏人情味。"],
        ],
        OFF: [
          ["adherence", "n.", "遵守；坚持；依附", "动词 adhere|形容词 adherent", "Rigid adherence to rules can reduce human warmth.", "僵化遵守规则会削弱人情味。"],
          ["assert", "v.", "断言；主张；维护", "第三人称 asserts|过去式 asserted|现在分词 asserting|名词 assertion", "Ritzer asserts that these characteristics are observable in many settings.", "里策断言，这些特征在许多场景中都能观察到。"],
          ["compartmentalize", "v.", "分隔；划分；分类处理", "第三人称 compartmentalizes|过去式 compartmentalized|现在分词 compartmentalizing|名词 compartmentalization", "Bureaucracy compartmentalized knowledge and roles.", "官僚制把知识和角色分隔开来。"],
          ["downside", "n.", "缺点；负面影响；不利方面", "复数 downsides", "The downside of McDonaldization is a loss of human richness.", "麦当劳化的缺点是人的丰富性受到损失。"],
          ["entail", "v.", "必然涉及；需要；导致", "第三人称 entails|过去式 entailed|现在分词 entailing", "Efficiency entails minimizing the time required for a task.", "效率意味着尽量减少完成任务所需的时间。"],
          ["humanity", "n.", "人类；人性；人道", "形容词 humane|副词 humanely", "World leaders could hardly imagine the crisis facing humanity in 2020.", "各国领导人几乎无法想象 2020 年人类面临的危机。"],
          ["irrationality", "n.", "非理性；不合理；无理性行为", "形容词 irrational|副词 irrationally", "An excessive focus on rationality can produce irrationality.", "对理性的过度追求反而可能产生非理性。"],
          ["prominence", "n.", "突出；重要；显著地位", "形容词 prominent|副词 prominently", "McDonaldization rose to prominence in the late twentieth century.", "麦当劳化在二十世纪后期变得引人注目。"],
          ["quantifiable", "adj.", "可量化的；可计量的", "动词 quantify|名词 quantification", "Calculability focuses on quantifiable objectives.", "可计算性关注可量化的目标。"],
          ["ripple", "n. / v.", "涟漪；连锁影响|泛起涟漪；扩散", "复数 ripples|过去式 rippled|现在分词 rippling", "Standardization has ripple effects throughout society.", "标准化会在整个社会产生连锁影响。"],
          ["routinize", "v.", "使常规化；使程序化；例行化", "第三人称 routinizes|过去式 routinized|现在分词 routinizing|名词 routinization", "Predictability is found in routinized production and delivery.", "可预测性体现在例行化的生产与交付中。"],
          ["transaction", "n.", "交易；事务；交互", "复数 transactions|动词 transact|形容词 transactional", "Rules can dominate every transaction and experience.", "规则可能支配每一次交易和每一种体验。"],
          ["wield", "v.", "行使；运用；挥舞", "第三人称 wields|过去式 wielded|现在分词 wielding", "Control is wielded by management to ensure predictability.", "管理层行使控制权，以确保可预测性。"],
        ],
      },
      B: {
        AWL: [
          ["accommodate", "v.", "容纳；适应；顾及", "第三人称 accommodates|过去式 accommodated|现在分词 accommodating|名词 accommodation", "A localized message can accommodate the audience's unique needs.", "本地化信息能够顾及受众的独特需求。"],
          ["attribute", "n. / v.", "特征；属性|把……归因于", "复数 attributes|过去式 attributed|现在分词 attributing|名词 attribution", "Competitive advantage refers to an attribute that creates value.", "竞争优势是指能够创造价值的某种特质。"],
          ["contrast", "n. / v.", "对比；对照；差异|形成对照", "复数 contrasts|过去式 contrasted|现在分词 contrasting", "The word but is often used to mark a contrast.", "单词 but 常用来表示对比。"],
          ["explicit", "adj.", "明确的；直接的；清楚表达的", "副词 explicitly|名词 explicitness", "Low-context communication relies heavily on explicit words.", "低语境交流高度依赖明确的言语信息。"],
          ["justify", "v.", "证明……合理；为……辩护", "第三人称 justifies|过去式 justified|现在分词 justifying|名词 justification", "Fundamental human needs may justify standardizing a product.", "基本的人类需求可能为产品标准化提供合理依据。"],
          ["presume", "v.", "假定；推测；擅自", "第三人称 presumes|过去式 presumed|现在分词 presuming|名词 presumption", "Marketers should not presume that standardized messages work everywhere.", "营销人员不应假定标准化信息在任何地方都有效。"],
          ["protocol", "n.", "礼仪；规程；协议", "复数 protocols", "Different cultures even have different protocols of gender roles.", "不同文化甚至有不同的性别角色规范。"],
          ["symbolism", "n.", "象征意义；象征体系；象征手法", "复数 symbolisms|动词 symbolize|形容词 symbolic", "High-context audiences often prefer symbolism over direct statements.", "高语境受众往往更偏好象征而非直接陈述。"],
          ["unique", "adj.", "独特的；唯一的；特有的", "比较级 more unique|最高级 most unique|名词 uniqueness|副词 uniquely", "Recent restrictions posed unique challenges to the work.", "近期的限制给这项工作带来了独特挑战。"],
          ["visual", "adj. / n.", "视觉的；看得见的|视觉材料；画面", "复数 visuals|副词 visually", "Neither a verbal nor a visual message can reach every audience unchanged.", "无论是文字信息还是视觉信息，都无法原封不动地触达所有受众。"],
        ],
        OFF: [
          ["anthropologist", "n.", "人类学家；研究人类社会与文化的人|人类学研究者", "复数 anthropologists|名词 anthropology|形容词 anthropological", "Edward Hall was a respected anthropologist.", "爱德华·霍尔是一位受人尊敬的人类学家。"],
          ["appeal", "v. / n.", "吸引；呼吁；上诉|吸引力；请求", "第三人称 appeals|过去式 appealed|现在分词 appealing|形容词 appealing", "Marketers must consider the local subgroup they are appealing to.", "营销人员必须考虑自己所吸引的是哪个当地子群体。"],
          ["blunder", "n. / v.", "严重错误；愚蠢的失误|犯大错", "复数 blunders|过去式 blundered|现在分词 blundering", "Cultural assumptions have led companies into costly marketing blunders.", "文化假设使一些公司犯下了代价高昂的营销错误。"],
          ["compromise", "v. / n.", "损害；妥协；折中|妥协；折中方案", "第三人称 compromises|过去式 compromised|现在分词 compromising", "Ethnocentric attributes can compromise localizability.", "民族中心主义特征会损害产品的可本地化程度。"],
          ["connotation", "n.", "含义；内涵；联想意义", "复数 connotations|动词 connote|形容词 connotative", "Some words carry a negative connotation in another market.", "有些词在另一个市场中会带有负面含义。"],
          ["cue", "n. / v.", "提示；线索；暗示|给……提示", "复数 cues|过去式 cued|现在分词 cueing", "Visual cues help consumers differentiate the product.", "视觉线索帮助消费者区分产品。"],
          ["customize", "v.", "定制；按需求调整；个性化", "第三人称 customizes|过去式 customized|现在分词 customizing|名词 customization", "Companies customize communications for cultural differences.", "企业会针对文化差异定制传播信息。"],
          ["embed", "v.", "嵌入；深植；使融入", "第三人称 embeds|过去式 embedded|现在分词 embedding", "Cultural similarities are deeply embedded in core product values.", "文化相似性深植于产品的核心价值中。"],
          ["empower", "v.", "赋权；使有能力；增强", "第三人称 empowers|过去式 empowered|现在分词 empowering|名词 empowerment", "Awareness of cultural differences empowers marketing professionals.", "对文化差异的认识增强了营销人员的行动能力。"], // taste-skill-ignore: 教材目标词
          ["ethnocentric", "adj.", "民族中心主义的；以本族文化为中心的", "名词 ethnocentrism|副词 ethnocentrically", "Ethnocentric views can blind marketers to local preferences.", "民族中心主义观点会使营销人员忽视当地偏好。"],
          ["innate", "adj.", "天生的；固有的；内在的", "副词 innately|名词 innateness", "The study examined people's innate responses to marketing communications.", "该研究考察了人们对营销传播的先天反应。"],
          ["omnipresent", "adj.", "无处不在的；普遍存在的", "名词 omnipresence|副词 omnipresently", "Culture is an omnipresent evolution of social behaviors.", "文化是不断演变且无处不在的社会行为。"],
          ["resemble", "v.", "像；类似于；与……相似", "第三人称 resembles|过去式 resembled|现在分词 resembling|名词 resemblance", "High-context audiences resemble groups that rely on shared context.", "高语境受众类似于依赖共同背景信息的群体。"],
          ["savvy", "adj. / n.", "精明能干的；有实际知识的|实际知识；精明", "比较级 savvier|最高级 savviest", "A savvy German executive recognized the need for local copy.", "一位精明的德国高管认识到了本地文案的必要性。"],
          ["subtlety", "n.", "细微差别；微妙；敏锐", "复数 subtleties|形容词 subtle|副词 subtly", "International marketing requires attention to cultural subtlety.", "国际营销需要关注文化上的细微差别。"],
        ],
      },
    },
  },
};

function buildLexicon(raw) {
  const result = [];
  Object.entries(raw).forEach(([unit, unitData]) => {
    Object.entries(unitData.readings).forEach(([reading, groups]) => {
      Object.entries(groups).forEach(([group, rows]) => {
        rows.forEach((row, index) => {
          const [word, pos, senses, forms, example, translation] = row;
          result.push({
            id: `${unit}-${reading}-${group}-${index + 1}`,
            word,
            pos,
            senses: senses.split("|"),
            forms: forms.split("|"),
            example,
            translation,
            unit: Number(unit),
            unitName: unitData.topic,
            reading,
            group,
            sourceLabel: `Unit ${unit} · ${reading === "A" ? "短篇" : "长篇"} · ${group}`,
          });
        });
      });
    });
  });
  return result;
}

window.LEXICON = buildLexicon(RAW_SCOPE);
