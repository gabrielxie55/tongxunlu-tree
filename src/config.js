// 每张卡：封面图、宽高比、动作、音效、两版字幕（轻口 / 重口）
// 想改字幕直接改 light / heavy，\n 是换行
// 坐标说明：u、v 是在照片上的位置（0~1，左上角是 0,0）

// 通讯录英雄：每张卡一段 ≤6 秒的名场面（assets/clips/ 下，tools/make_cards.py 生成）
// who 是卡片右下角的署名；posterT 是封面取的第几秒（圣诞帽按那一帧的脸戴）
// 顺序 = 数字键 1~0，最后一张 cupcakke 彩蛋按 = 键翻到
const clip = (id, who, aspect, posterT, light, heavy) => ({
  id, who, aspect, posterT, light, heavy, act: 'clip',
  src: `assets/clips/${id}.jpg`, video: `assets/clips/${id}.mp4`, faces: `assets/clips/${id}.json`,
});
export const PHOTOS = [
  clip('nyn', '那艺娜', 0.752, 3.0, 'Merry Christmas\n中国的朋友们', '中国的朋友们\n今晚来我烟囱玩'),
  clip('smqy', '三梦奇缘', 0.75, 2.5, '不是麋鹿问题\n就是雪橇问题', '不是麋鹿问题\n就是烟囱太紧'),
  clip('wrm', '万人迷', 0.925, 1.5, '平安夜没人陪\n我EMO了', '白袜里没有茄子\n我EMO了'), // 《我EMO了》MV 抡晾衣架那段
  clip('sre', '施柔儿', 0.75, 1.0, '圣诞穿搭\n第一得有尺度', '第一白袜 第二茄子\n第三是猛 第四刺激'),
  clip('kxj', '开心姐', 0.75, 1.7, '感谢这些麋鹿\n来到我的直播间', '感谢这些器官\n来到我的圣诞袜'),
  clip('gz', '郭子', 0.887, 0.1, '圣诞猕猴桃\n酸到叫出来', 'Jingle 叫 Jingle 叫\n一路叫到底'),
  clip('wy', '完颜慧德', 0.748, 4.5, '早知袜中有礼物\n夜点明灯等圣诞', '早知袜中有茄子\n夜点明灯下苦心'),
  clip('ljx', '廖景萱', 0.75, 0.5, '喜欢我演的\n圣诞老人么么哒', '圣诞老人那么多人演过\n干嘛非骑我的麋鹿呀'),
  clip('zj', '肘姐', 0.89, 2.0, '答应我\n圣诞先把普拉蒂卸载', '把普拉蒂卸载\n只收我的圣诞茄子'),
  clip('zyt', '周阴婷', 0.669, 2.5, '圣诞榜单没进\n雪橇上却是销冠', '树下很惨淡\n床上却是销冠'),
  clip('jy', '简英', 0.771, 3.2, '圣诞不送礼物的\n都是蠕虫', '圣诞袜里没茄子\n啥也不是'), // 「蠕虫…啥也不是天天的」
  clip('fj', '凤姐', 0.75, 2.0, '往后推三百年\n没有圣诞老人配得上我', '比不过我的智商\n就拿茄子来弥补'), // 「往后推三百年…在身高和相貌上来弥补」
  clip('hmm', '胡妈妈', 0.75, 2.5, '谢谢各位老板\n圣诞路子也宽', '谢谢「沃爱吃茄子」\n送的圣诞袜'), // 读粉丝 ID
  clip('zym', '章鱼妹', 0.744, 2.0, '全世界都在讲\nMerry Christmas', '全世界都在讲\n白袜和茄子'), // 中郭话
  // 彩蛋：cupcakke 版的套娃假发原样搬过来
  { id: 'purple-bob', who: 'cupcakke', src: 'assets/photos/purple-bob.jpg', alts: ['pink', 'blonde', 'red'].map(k => `assets/photos/purple-bob-${k}.jpg`), aspect: 1, act: 'wigFlew', sfx: 'my-wig-flew-mommy',
    light: 'Jingle bells jingle bells\nmy wig flew all the way',
    heavy: 'Jingle balls jingle balls\nmy wig flew all the way' },
];

// 动作里另外插的原声（启动时一起加载）
export const EXTRA_SFX = ['yum-yum', 'papi', 'kinky', 'wet', 'a-is-for-ahh', 'oh-my-god'];

export const TEXT = {
  light: { title: 'Merry\n  通讯录-mas', sub: '伸手抓一位通讯录英雄' }, // \n 换行，标题分两行，免得压到树顶
  heavy: { title: 'Merry\n  通讯录-mas', sub: '伸手就有圣诞茄子' },
};

// 手势提示（按状态显示）
export const HINTS = {
  noCam: '点「📷 手势」开摄像头玩 · 也可以直接拖动、点卡片',
  noHand: '把手举到镜头前 · 手放左右转圈，往前推放大、往后收缩小',
  open: '🖐 炸开了 · 握拳收回成树',
  fist: '✊ 收回来了 · 张开手炸开',
  pinch: '🤏 抓到一位英雄 · 张开手放回去',
  point: '🤘 比个摇滚手势（食指+小指）或食指连着绕两圈 · 英雄们连成一圈飞 · 🤏 捏一下抓英雄',
  victory: '✌️ 下雪啦',
  thumb: '👍 灯全开',
  circle: '🌀 英雄们连成一圈飞起来啦',
  touch: '点卡片抓英雄 · 拖动转圈 · 两指缩放 · 也能开📷手势玩',
  touchFocus: '再点一下卡片重播 · 点空白处放回去',
  tvFocus: 'OK 重播 · ←→ 换一位 · 返回键 放回去',
  tv: '遥控器：OK 抓英雄 / 重播 · ←→ 转圈 / 换人 · ↑ 炸开 · ↓ 连成一圈飞 · 返回 放回去',
};
