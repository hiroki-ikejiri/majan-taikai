// 麻雀クイズの問題データ。
// 問題を増やすときは、同じ形式のオブジェクトを各配列へ追加する。

export const QUIZ_CATEGORIES = [
  {
    id: 'rules',
    title: '役・ルールクイズ',
    description: '役や基本ルールを4択で確認',
  },
  {
    id: 'waits',
    title: '待ち牌当て',
    description: 'テンパイ形から待ち牌を当てる',
  },
];

export const QUIZ_QUESTIONS = {
  rules: [
    {
      id: 'rules-chiitoitsu',
      question: '門前で、異なる牌を2枚ずつ7組そろえる役は？',
      options: [
        { id: 'toitoi', label: '対々和' },
        { id: 'chiitoitsu', label: '七対子' },
        { id: 'iipeiko', label: '一盃口' },
        { id: 'honroutou', label: '混老頭' },
      ],
      answer: 'chiitoitsu',
      explanation: '七対子（チートイツ）です。7種類の対子をそろえる門前限定の2翻役で、一般的なルールでは25符固定です。',
    },
    {
      id: 'rules-tanyao',
      question: '数牌の2〜8だけで手牌を作る役は？',
      options: [
        { id: 'pinfu', label: '平和' },
        { id: 'tanyao', label: '断么九' },
        { id: 'sanshoku', label: '三色同順' },
        { id: 'chanta', label: '混全帯么九' },
      ],
      answer: 'tanyao',
      explanation: '断么九（タンヤオ）です。1・9・字牌を使わず、2〜8の数牌だけで作ります。鳴いても成立するかは大会ルールによります。',
    },
    {
      id: 'rules-furiten',
      question: '自分の捨て牌に待ち牌が1枚でもある状態を何という？',
      options: [
        { id: 'furiten', label: 'フリテン' },
        { id: 'noten', label: 'ノーテン' },
        { id: 'karaten', label: 'カラテン' },
        { id: 'double-riichi', label: 'ダブルリーチ' },
      ],
      answer: 'furiten',
      explanation: 'フリテンです。待ち牌の一部を自分で捨てている場合、ほかの待ち牌を含めてロンできません。ツモならあがれます。',
    },
    {
      id: 'rules-dealer-hand',
      question: '配牌が終わった直後、親が最初に持っている牌は何枚？',
      options: [
        { id: 'thirteen', label: '13枚' },
        { id: 'fourteen', label: '14枚' },
        { id: 'fifteen', label: '15枚' },
        { id: 'sixteen', label: '16枚' },
      ],
      answer: 'fourteen',
      explanation: '親は14枚、子は13枚から始まります。親は最初のツモをせず、14枚から1枚切って対局を始めます。',
    },
  ],
  waits: [
    {
      id: 'waits-ryanmen-1',
      question: 'この手牌の待ち牌は？',
      hand: ['1萬', '2萬', '3萬', '4萬', '5萬', '6萬', '1筒', '2筒', '3筒', '5索', '5索', '6索', '7索'],
      options: [
        { id: '5s8s', label: '5索・8索' },
        { id: '4s7s', label: '4索・7索' },
        { id: '6s9s', label: '6索・9索' },
        { id: '8s', label: '8索だけ' },
      ],
      answer: '5s8s',
      explanation: '6索・7索が両面形なので、5索または8索で順子が完成します。5索は手牌に2枚ありますが、残り2枚が待ち牌です。',
    },
    {
      id: 'waits-ryanmen-2',
      question: 'この手牌の待ち牌は？',
      hand: ['2萬', '3萬', '4萬', '6萬', '7萬', '8萬', '1筒', '2筒', '3筒', '白', '白', '4索', '5索'],
      options: [
        { id: '2s5s', label: '2索・5索' },
        { id: '3s6s', label: '3索・6索' },
        { id: '4s7s', label: '4索・7索' },
        { id: '6s', label: '6索だけ' },
      ],
      answer: '3s6s',
      explanation: '4索・5索が両面形なので、3索または6索で順子が完成します。白の対子が雀頭です。',
    },
    {
      id: 'waits-kanchan',
      question: 'この手牌の待ち牌は？',
      hand: ['1萬', '1萬', '1萬', '2筒', '3筒', '4筒', '5索', '6索', '7索', '9筒', '9筒', '1索', '3索'],
      options: [
        { id: '1s', label: '1索' },
        { id: '2s', label: '2索' },
        { id: '3s', label: '3索' },
        { id: '2s4s', label: '2索・4索' },
      ],
      answer: '2s',
      explanation: '1索・3索の間を埋める2索だけが待ちです。この形をカンチャン待ちといいます。',
    },
    {
      id: 'waits-penchan',
      question: 'この手牌の待ち牌は？',
      hand: ['1萬', '2萬', '3萬', '1筒', '2筒', '3筒', '1索', '2索', '3索', '中', '中', '8萬', '9萬'],
      options: [
        { id: '6m9m', label: '6萬・9萬' },
        { id: '7m', label: '7萬だけ' },
        { id: '7m10m', label: '7萬・10萬' },
        { id: '8m', label: '8萬だけ' },
      ],
      answer: '7m',
      explanation: '8萬・9萬に7萬が加わると順子が完成します。端に寄ったこの形をペンチャン待ちといいます。',
    },
  ],
};
