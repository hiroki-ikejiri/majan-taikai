// 麻雀クイズの問題データ。
// 問題を増やすときは、同じ形式のオブジェクトを各配列へ追加する。

export const QUIZ_CATEGORIES = [
  {
    id: 'rules',
    title: '役・ルールクイズ',
    description: '符・点数・実戦ルールを4択で確認',
  },
  {
    id: 'waits',
    title: '待ち牌当て',
    description: '複合形を含むテンパイから待ちを読む',
  },
];

export const QUIZ_QUESTIONS = {
  rules: [
    {
      id: 'rules-score-40-3',
      question: '子の40符3翻をロン。積み棒・供託なしの点数は？',
      options: [
        { id: '3900', label: '3,900点' },
        { id: '5200', label: '5,200点' },
        { id: '6400', label: '6,400点' },
        { id: '8000', label: '8,000点' },
      ],
      answer: '5200',
      explanation: '40符3翻の基本点は40×2の5乗＝1,280点。子のロンは4倍して5,120点を100点単位に切り上げるため、5,200点です。',
    },
    {
      id: 'rules-pinfu-tsumo',
      question: '門前の平和をツモ。ほかの役・ドラなしなら何符何翻？',
      options: [
        { id: '20-1', label: '20符1翻' },
        { id: '20-2', label: '20符2翻' },
        { id: '30-1', label: '30符1翻' },
        { id: '30-2', label: '30符2翻' },
      ],
      answer: '20-2',
      explanation: '平和のツモはツモ符を加えず20符。役は平和1翻＋門前清自摸和1翻で、合計20符2翻です。',
    },
    {
      id: 'rules-honor-anko',
      question: '役牌の「白」を暗刻で持っている。この刻子は何符？',
      options: [
        { id: '4', label: '4符' },
        { id: '8', label: '8符' },
        { id: '16', label: '16符' },
        { id: '32', label: '32符' },
      ],
      answer: '8',
      explanation: '么九牌・字牌の暗刻は8符です。明刻なら4符、暗槓なら32符になります。',
    },
    {
      id: 'rules-riichi-pass',
      question: 'リーチ後、ロンできる牌を見逃した。その後のあがりは？',
      options: [
        { id: 'next-turn', label: '次の自分のツモ以降はロンできる' },
        { id: 'same-turn', label: '同巡だけロンできない' },
        { id: 'tsumo-only', label: '局終了までロンできないが、ツモはできる' },
        { id: 'chombo', label: '見逃した時点でチョンボになる' },
      ],
      answer: 'tsumo-only',
      explanation: 'リーチ後にあがり牌を見逃すと、以後はフリテン扱いです。その局はロンできませんが、自分であがり牌をツモればあがれます。',
    },
  ],
  waits: [
    {
      id: 'waits-nobetan',
      question: 'この手牌の待ち牌は？',
      hand: ['2萬', '3萬', '4萬', '5萬', '1筒', '2筒', '3筒', '4筒', '5筒', '6筒', '7索', '8索', '9索'],
      options: [
        { id: '2m5m', label: '2萬・5萬' },
        { id: '1m4m', label: '1萬・4萬' },
        { id: '3m6m', label: '3萬・6萬' },
        { id: '2m5m8m', label: '2萬・5萬・8萬' },
      ],
      answer: '2m5m',
      explanation: '萬子の2345は、2萬を雀頭にして345を順子にする形と、234を順子にして5萬を雀頭にする形があります。ノベタンの2萬・5萬待ちです。',
    },
    {
      id: 'waits-three-sided',
      question: 'この手牌の待ち牌は？',
      hand: ['2萬', '3萬', '4萬', '5萬', '6萬', '1筒', '2筒', '3筒', '7索', '8索', '9索', '東', '東'],
      options: [
        { id: '1m4m7m', label: '1萬・4萬・7萬' },
        { id: '2m5m8m', label: '2萬・5萬・8萬' },
        { id: '3m6m', label: '3萬・6萬' },
        { id: '1m7m', label: '1萬・7萬' },
      ],
      answer: '1m4m7m',
      explanation: '萬子の23456は、1萬なら123＋456、4萬なら234＋456、7萬なら234＋567に分けられます。1萬・4萬・7萬の三面待ちです。',
    },
    {
      id: 'waits-junsei-chuuren',
      question: 'この手牌の待ち牌は？',
      hand: ['1萬', '1萬', '1萬', '2萬', '3萬', '4萬', '5萬', '6萬', '7萬', '8萬', '9萬', '9萬', '9萬'],
      options: [
        { id: '1m9m', label: '1萬・9萬' },
        { id: '2m8m', label: '2萬〜8萬' },
        { id: 'all-m', label: '1萬〜9萬すべて' },
        { id: '3m6m9m', label: '3萬・6萬・9萬' },
      ],
      answer: 'all-m',
      explanation: '同じ色の1112345678999は、1〜9のどの牌でも4面子1雀頭に組み替えられる純正九蓮宝燈の九面待ちです。',
    },
    {
      id: 'waits-entotsu',
      question: 'この手牌の待ち牌は？',
      hand: ['3萬', '3萬', '3萬', '4萬', '5萬', '1筒', '2筒', '3筒', '7索', '8索', '9索', '東', '東'],
      options: [
        { id: '3m6m', label: '3萬・6萬' },
        { id: '3m6m-east', label: '3萬・6萬・東' },
        { id: '2m3m5m6m', label: '2萬・3萬・5萬・6萬' },
        { id: 'east', label: '東だけ' },
      ],
      answer: '3m6m-east',
      explanation: '3萬なら333＋345、6萬なら333＋456が完成します。さらに東なら東を刻子、33を雀頭、345を順子に組み替えられるため、3萬・6萬・東の三面待ちです。',
    },
  ],
};
