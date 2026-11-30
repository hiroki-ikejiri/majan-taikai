// 大会の流れを画面から通して確かめる E2E テスト（デモモード）
import { test, expect } from './fixtures.js';
import { buildTournament, resultsFor, seed, fillScores, NAMES8, DEMO_KEY } from './helpers.js';

test.describe('大会作成', () => {
  test('人数 → 名前（表の読み込み・手入力） → ルール → 作成 → 共有 URL', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.getByRole('button', { name: '＋ 新しい大会を作る' }).click();

    await expect(page.getByRole('heading', { name: '今回の大会は何人？' })).toBeVisible();
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('第12回大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();

    // マークダウンの表から 6 人
    await page.locator('textarea').first().fill(
      ['| No | 名前 | 所属 |', '|---|---|---|', ...NAMES8.slice(0, 6).map((n, i) => `| ${i + 1} | ${n} | 本社 |`)].join('\n'),
    );
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.locator('.count-line')).toHaveText('6 / 8 人');

    // 人数が足りないと先へ進めない
    await page.getByRole('button', { name: '次へ（ルール）' }).click();
    await expect(page.locator('.toast.error')).toHaveText('あと 2 人足りません。名前を追加するか、「仮の名前で埋める」を使ってください');
    await expect(page.locator('.count-hint')).toHaveText('あと 2 人足りません。名前を追加するか、「仮の名前で埋める」を使ってください');

    // 手入力で 2 人（重複は無視される）
    await page.locator('textarea').first().fill('"伊藤", \'渡辺\'、池尻');
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.locator('.count-line')).toHaveText('8 / 8 人');
    await page.getByRole('button', { name: '次へ（ルール）' }).click();

    // ウマを 10-20、レートを 50 円（点5）、場代を事前徴収にする
    await page.getByRole('button', { name: '10-20' }).click();
    await page.getByRole('button', { name: '50円（点5）' }).click();
    await expect(page.getByLabel('レート（円）')).toHaveValue('50');
    await page.getByRole('button', { name: '事前に徴収済み' }).click();
    await expect(page.getByText('オカ（トップ賞）は自動で +20 になります')).toBeVisible();
    await expect(page.locator('.uma-label')).toHaveText('1位 +20 / 2位 +10 / 3位 -10 / 4位 -20');
    // ウマは入力欄なしでボタンだけ
    await expect(page.getByLabel('1位のウマ')).toHaveCount(0);
    // 返しを変えるとオカがすぐ計算し直される（(35000 - 25000) × 4 ÷ 1000 = +40）
    await page.getByLabel('返し').fill('35000');
    await expect(page.locator('.oka-label')).toHaveText('オカ（トップ賞）は自動で +40 になります');
    await page.getByLabel('返し').fill('30000');
    await expect(page.locator('.oka-label')).toHaveText('オカ（トップ賞）は自動で +20 になります');
    await page.getByRole('button', { name: '次へ（確認）' }).click();

    await expect(page.getByText('予選 6 回 ＋ 決勝 1 回')).toBeVisible();
    await expect(page.getByText('+20 / +10 / -10 / -20')).toBeVisible();
    await expect(page.getByText('1000 点 50 円・チップ 500 円')).toBeVisible();
    await expect(page.getByText('事前に徴収済み')).toBeVisible();
    await page.getByRole('button', { name: 'この内容で大会を作る' }).click();

    // 卓割りの作成に数秒かかるので長めに待つ
    await expect(page.getByRole('heading', { name: '参加者に共有' })).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('.url-box')).toContainText('#/t/');
    // QR コードの部品は cdnjs から読み込むので、通信が遅いときのために長めに待つ
    await expect(page.locator('.qr svg')).toBeVisible({ timeout: 20_000 });

    // 次の大会作成では過去の参加者が選べる
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('第13回大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await expect(page.getByRole('heading', { name: '過去の参加者から選ぶ' })).toBeVisible();
    await page.getByRole('button', { name: /池尻/ }).click();
    await expect(page.locator('.count-line')).toHaveText('1 / 8 人');
  });

  test('名前が足りない分をゲスト1、ゲスト2…で埋めて作れる', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('ゲスト大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await page.locator('textarea').first().fill('池尻\n山田\n佐藤');
    await page.getByRole('button', { name: '追加', exact: true }).click();

    await page.getByRole('button', { name: '残り 5 人を仮の名前（ゲスト1…）で埋める' }).click();
    await expect(page.locator('.count-line')).toHaveText('8 / 8 人');
    await expect(page.locator('.name-chip')).toHaveText(['池尻×', '山田×', '佐藤×', 'ゲスト1×', 'ゲスト2×', 'ゲスト3×', 'ゲスト4×', 'ゲスト5×']);
    await expect(page.getByRole('button', { name: /仮の名前/ })).toHaveCount(0);

    await page.getByRole('button', { name: '次へ（ルール）' }).click();
    await page.getByRole('button', { name: '次へ（確認）' }).click();
    await page.getByRole('button', { name: 'この内容で大会を作る' }).click();
    // 卓割りの作成に数秒かかるので長めに待つ
    await expect(page.getByRole('heading', { name: '参加者に共有' })).toBeVisible({ timeout: 15_000 });

    // 仮の名前は過去の参加者に残らない
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('次の大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await expect(page.locator('.chip', { hasText: '池尻' })).toBeVisible();
    await expect(page.locator('.chip', { hasText: 'ゲスト' })).toHaveCount(0);
  });

  test('テキストファイル（田中、加藤、…）から名前を読み込める', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('ファイル大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await page.getByLabel('名前のファイルを選ぶ').setInputFiles({
      name: 'names.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from('田中、加藤、　\n佐藤,鈴木;"高橋"\n「伊藤」『渡辺』\n- 山田 太郎\n'),
    });
    await expect(page.locator('textarea').first()).toHaveValue(/田中、加藤/);
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.locator('.count-line')).toHaveText('8 / 8 人');
    await expect(page.locator('.name-chip')).toHaveText(['田中×', '加藤×', '佐藤×', '鈴木×', '高橋×', '伊藤×', '渡辺×', '山田 太郎×']);
  });

  test('予選の回数と決勝の有無を選べる', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('回数大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await page.getByRole('button', { name: /仮の名前/ }).click();
    await page.getByRole('button', { name: '次へ（ルール）' }).click();

    await expect(page.locator('.rounds-summary')).toHaveText('予選 6 回 ＋ 決勝 1 回（全 7 回戦）');
    // 全員と当たるには予選が何回いるかの目安が出る
    await expect(page.locator('.meet-all-hint')).toHaveText(/8 人で全員と当たるには、予選が最低 3 回いります。今の 6 回なら/);
    await page.getByLabel('予選の回数').fill('1');
    await expect(page.locator('.meet-all-hint')).toHaveText('8 人で全員と当たるには予選 3 回が必要です。今の 1 回だと、1 人あたり 4 人以上とは当たりません');
    await page.getByRole('button', { name: '7回', exact: true }).click();
    await expect(page.locator('.rounds-summary')).toHaveText('予選 7 回 ＋ 決勝 1 回（全 8 回戦）');
    await page.getByRole('button', { name: '決勝なし' }).click();
    await expect(page.locator('.rounds-summary')).toHaveText('全 7 回戦（決勝なし）');
    await page.getByRole('button', { name: '決勝あり（成績順の卓）' }).click();
    await page.getByLabel('予選の回数').fill('3');
    await expect(page.locator('.rounds-summary')).toHaveText('予選 3 回 ＋ 決勝 1 回（全 4 回戦）');
    await page.getByLabel('予選の回数').fill('7');

    await page.getByRole('button', { name: '次へ（確認）' }).click();
    await expect(page.getByText('予選 7 回 ＋ 決勝 1 回')).toBeVisible();
    await expect(page.locator('.meet-all-hint')).toHaveText(/予選が最低 3 回いります。今の 7 回なら/);
    await page.getByRole('button', { name: 'この内容で大会を作る' }).click();
    // 作っている間は「作成中」と出る
    await expect(page.getByRole('button', { name: /卓割りを作成中/ })).toBeVisible();
    await expect(page.getByRole('heading', { name: '参加者に共有' })).toBeVisible({ timeout: 15_000 });

    // 作成後の設定では回戦の数は変えられない
    await page.getByRole('link', { name: '設定' }).click();
    await expect(page.locator('.rounds-summary')).toHaveText('予選 7 回 ＋ 決勝 1 回（全 8 回戦）');
    await expect(page.getByLabel('予選の回数')).toHaveCount(0);
  });

  test('空白区切りの名前も読める', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('空白大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();

    // 3 つ以上並んでいればそのまま分かれる
    await page.locator('textarea').first().fill('ikejiri sato tanaka yamaguti');
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.locator('.count-line')).toHaveText('4 / 8 人');

    // 2 語はフルネーム扱い。チェックを付けると 2 人に分かれる
    await page.locator('textarea').first().fill('山田 太郎');
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.locator('.name-chip', { hasText: '山田 太郎' })).toBeVisible();
    await page.locator('textarea').first().fill('鈴木 高橋');
    await page.getByLabel('空白も区切りにする').check();
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.locator('.count-line')).toHaveText('7 / 8 人');
  });

  test('名前が多すぎるときは、何人多いかと直し方を出す', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('多すぎ大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await page.locator('textarea').first().fill('a、b、c、d、e、f、g、h、i');
    await page.getByRole('button', { name: '追加', exact: true }).click();
    await expect(page.locator('.count-hint')).toHaveText('1 人多いです。名前の「×」を押して 8 人にしてください');
    await page.getByRole('button', { name: '次へ（ルール）' }).click();
    await expect(page.locator('.toast.error')).toHaveText('1 人多いです。名前の「×」を押して 8 人にしてください');
    await page.locator('.name-chip', { hasText: 'i' }).click();
    await expect(page.locator('.count-hint')).toHaveCount(0);
  });

  test('次のステップに進むと、ページの一番上から表示する', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('スクロール大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await page.getByRole('button', { name: /仮の名前/ }).click();
    // ページの下のほうまでスクロールしてから押す
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await page.getByRole('button', { name: '次へ（ルール）' }).click();
    await expect(page.getByRole('heading', { name: 'ルール', exact: true })).toBeVisible();
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });

  test('前に作った大会のルールは、説明つきのたたんだ欄から選んでコピーする', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    // 1 つ目の大会（レート 50 円）を作る
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('前の大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await page.getByRole('button', { name: /仮の名前/ }).click();
    await page.getByRole('button', { name: '次へ（ルール）' }).click();
    await expect(page.getByText('前に作った大会のルールを使う（任意）')).toHaveCount(0);
    await page.getByRole('button', { name: '50円（点5）' }).click();
    await page.getByRole('button', { name: '次へ（確認）' }).click();
    await page.getByRole('button', { name: 'この内容で大会を作る' }).click();
    // 卓割りの作成に数秒かかるので、作り終わるのを待ってから次へ進む
    await expect(page.getByRole('heading', { name: '参加者に共有' })).toBeVisible({ timeout: 15_000 });

    // 2 つ目の大会では、たたんだ欄から選ぶ
    await page.goto('/#/new');
    await page.getByRole('button', { name: '8人', exact: true }).click();
    await page.getByPlaceholder('第11回大会').fill('次の大会');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await page.getByRole('button', { name: /仮の名前/ }).click();
    await page.getByRole('button', { name: '次へ（ルール）' }).click();
    await expect(page.getByLabel('ルールをコピーする大会')).toBeHidden();
    await page.getByText('前に作った大会のルールを使う（任意）').click();
    await page.getByRole('button', { name: 'このルールをコピー' }).click();
    await expect(page.locator('.toast.error')).toHaveText('コピーしたい大会を選んでください');
    await page.getByLabel('ルールをコピーする大会').selectOption({ index: 1 });
    await page.getByRole('button', { name: 'このルールをコピー' }).click();
    await expect(page.locator('.toast.ok').last()).toHaveText('「前の大会」のルールをコピーしました');
    await expect(page.getByLabel('レート（円）')).toHaveValue('50');
  });

  test('4 の倍数でない人数は受け付けない', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'デモ主催者として始める' }).click();
    await page.goto('/#/new');
    await page.locator('input[type=number]').fill('10');
    await page.getByPlaceholder('第11回大会').fill('x');
    await page.getByRole('button', { name: '次へ（参加者）' }).click();
    await expect(page.locator('.toast.error')).toContainText('4 の倍数');
  });
});

test.describe('参加者', () => {
  test('5つ目のクイズタブで回答し、タブ移動や再読み込み後も進捗を保つ', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(`/#/t/${t.id}/quiz`);

    const participantNav = page.getByRole('navigation', { name: '参加者メニュー' });
    await expect(participantNav.getByRole('link')).toHaveCount(5);
    await expect(participantNav.getByRole('link')).toHaveText(['ホーム', '結果入力', '全体順位', '精算', 'クイズ']);

    await page.getByRole('button', { name: /役・ルールクイズ/ }).click();
    await expect(page.getByRole('heading', { name: '子の40符3翻をロン。積み棒・供託なしの点数は？' })).toBeVisible();
    await page.getByRole('button', { name: /3,900点/ }).click();
    await expect(page.getByRole('heading', { name: '不正解' })).toBeVisible();
    await expect(page.getByText('正解：5,200点')).toBeVisible();
    await expect(page.getByText(/40符3翻の基本点/)).toBeVisible();

    // 別タブへ移動して戻っても、回答と解説が残る
    await participantNav.getByRole('link', { name: 'ホーム' }).click();
    await page.getByRole('navigation', { name: '参加者メニュー' }).getByRole('link', { name: 'クイズ' }).click();
    await expect(page.getByRole('heading', { name: '不正解' })).toBeVisible();

    // 再読み込みでも、この端末に保存した進捗から再開する
    await page.reload();
    await expect(page.getByRole('heading', { name: '不正解' })).toBeVisible();
    await page.getByRole('button', { name: '‹ 種類を選ぶ' }).click();
    await page.getByRole('button', { name: /待ち牌当て/ }).click();
    await expect(page.locator('.mahjong-tile')).toHaveCount(13);
    expect(await page.locator('.mahjong-hand').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.getByRole('button', { name: /^A 2萬・5萬$/ }).click();
    await expect(page.getByRole('heading', { name: '正解！' })).toBeVisible();
  });

  test('全回戦の終了後もクイズを開ける', async ({ page }) => {
    const t = buildTournament({ id: 'finished' });
    t.data.schedule['7'] = [
      { label: 'A', players: ['p1', 'p2', 'p3', 'p4'] },
      { label: 'B', players: ['p5', 'p6', 'p7', 'p8'] },
    ];
    await seed(page, { tournament: t, results: resultsFor(t, [1, 2, 3, 4, 5, 6, 7]), me: 'p1' });
    await page.goto(`/#/t/${t.id}/quiz`);

    await expect(page.getByRole('heading', { name: '麻雀クイズ' })).toBeVisible();
    await expect(page.getByRole('button', { name: /役・ルールクイズ/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /待ち牌当て/ })).toBeVisible();
  });

  test('名前を選ぶと自分の卓が出て、結果を入力するとポイントと順位が出る', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t });
    await page.goto(`/#/t/${t.id}`);

    await expect(page.getByRole('heading', { name: 'あなたはだれ？' })).toBeVisible();
    await page.getByRole('button', { name: '池尻' }).click();

    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    await expect(page.locator('.hero-sub')).toHaveText('第1回戦');
    await expect(page.locator('.table-label')).toHaveText(`${myTable.label}卓`);
    await expect(page.locator('.member')).toHaveCount(4);

    await page.getByRole('link', { name: '結果を入力する' }).click();
    // 合計がずれていると保存できない
    await fillScores(page, [42000, 33000, 26000, 0]);
    await expect(page.locator('.total-bar')).toContainText('+1,000 点ずれ');
    await expect(page.getByRole('button', { name: '確認して保存' })).toBeDisabled();
    // マイナス点（−1,000）を入れると OK
    await fillScores(page, [42000, 33000, 26000, -1000]);
    await expect(page.locator('.total-bar')).toContainText('OK');
    await expect(page.locator('.pt-preview')).toHaveText(['+62', '+13', '-14', '-61']);

    await page.getByRole('button', { name: '確認して保存' }).click();
    await expect(page.getByRole('heading', { name: 'この内容で保存しますか？' })).toBeVisible();
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('保存しました');

    // ホームに戻って結果と順位が出る
    await expect(page.locator('.status.ok')).toContainText('結果入力済み');
    await expect(page.locator('.stat-value').first()).toContainText('位');
    await page.getByRole('link', { name: '全体順位を見る' }).click();
    await expect(page.locator('.rank-row').first().locator('.rank-total')).toHaveText('+62');
    await expect(page.locator('.final-line')).toHaveText('▲ 決勝 A 卓 ▲');
  });

  test('同じ卓の二重入力は防がれ、別タブの入力がすぐ反映される', async ({ page, context }) => {
    const t = buildTournament();
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    await fillScores(page, [25000, 25000, 25000, 25000]);

    // 同じ卓の別の人（別タブ）が先に保存する
    const other = await context.newPage();
    await other.goto(`/#/t/${t.id}`);
    // 同じブラウザなので名前を選び直して別の人になる
    await other.getByRole('button', { name: '名前を選び直す' }).click();
    await other.getByRole('button', { name: NAMES8[Number(myTable.players[1].slice(1)) - 1] }).click();
    await other.getByRole('link', { name: '結果を入力する' }).click();
    await fillScores(other, [40000, 30000, 20000, 10000]);
    await other.getByRole('button', { name: '確認して保存' }).click();
    await other.getByRole('button', { name: '保存する' }).click();
    await expect(other.locator('.toast.ok')).toHaveText('保存しました');

    // 元のタブは、入力欄から指を離すと入力済みの表示に切り替わる（別タブの更新が反映される）
    await page.locator('.score-input').nth(3).blur();
    await expect(page.locator('.confirm-table')).toBeVisible();
    // 同じブラウザ（同じ端末）からの入力なので、このタブからも取り消せる
    await expect(page.getByText('次の回戦が始まるまでなら、取り消して入れ直せます')).toBeVisible();
  });

  test('3 人分を入れると 4 人目の点数が自動で入る', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    const inputs = page.locator('.score-input');
    await inputs.nth(0).fill('420');
    await inputs.nth(1).fill('330');
    await inputs.nth(2).fill('260');
    // 100,000 − 101,000 = −1,000 点
    await expect(inputs.nth(3)).toHaveValue('10');
    await expect(page.locator('.sign').nth(3)).toHaveText('−');
    await expect(page.locator('.auto-badge').nth(3)).toBeVisible();
    await expect(page.locator('.total-bar')).toContainText('OK');
    await expect(page.locator('.pt-preview')).toHaveText(['+62', '+13', '-14', '-61']);
    // 1 人目を直すと 4 人目も計算し直す
    await inputs.nth(0).fill('400');
    await expect(inputs.nth(3)).toHaveValue('10');
    await expect(page.locator('.sign').nth(3)).toHaveText('+');
    await expect(page.getByRole('button', { name: '確認して保存' })).toBeEnabled();
  });

  test('名前選びはゲスト1、ゲスト2…ゲスト10 の順に並ぶ', async ({ page }) => {
    const names = Array.from({ length: 12 }, (_, i) => `ゲスト${i + 1}`);
    const t = buildTournament({ names });
    await seed(page, { tournament: t });
    await page.goto(`/#/t/${t.id}`);
    await expect(page.locator('.name-btn')).toHaveText(names);
  });

  test('結果がないうちは順位を出さず、結果入力は今の回戦までしか選べない', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/rank`);
    await expect(page.getByText('まだ結果がありません。第1回戦の結果が入ると、ここに順位が出ます。')).toBeVisible();
    await expect(page.locator('.rank-row')).toHaveCount(0);
    await page.goto(`/#/t/${t.id}/input`);
    // 第1回戦しか選べない（先の回戦にまちがって入力しない）
    await expect(page.locator('.picker select').first().locator('option')).toHaveText(['第1回戦']);
  });

  test('結果入力は卓の 4 人の名前が並び、同じ人を選ぶ欄はない', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    const names = myTable.players.map((id) => NAMES8[Number(id.slice(1)) - 1]);
    await expect(page.locator('.seat-name')).toHaveText(names);
    await expect(page.locator('select.seat-select')).toHaveCount(0);
    await expect(page.getByText(/東|南家|西家|北家/)).toHaveCount(0);
  });

  test('自分が入力した結果は、次の回戦が始まるまで取り消して入れ直せる', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    await fillScores(page, [40000, 30000, 20000, 10000]);
    await page.getByRole('button', { name: '確認して保存' }).click();
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('保存しました');

    await page.goto(`/#/t/${t.id}/input`);
    page.once('dialog', (dlg) => dlg.accept());
    await page.getByRole('button', { name: '入力を取り消す' }).click();
    await expect(page.locator('.toast.ok').last()).toHaveText('入力を取り消しました。もう一度入力してください');
    // 卓は未入力に戻り、入力フォームが出る
    await expect(page.locator('.score-input')).toHaveCount(4);
  });

  test('ほかの人の入力や、次の回戦が始まったあとの入力は取り消せない', async ({ page }) => {
    const t = buildTournament();
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    const results = resultsFor(t, [1]);
    // 自分の卓はほかの端末から入力された結果
    results[`1-${myTable.label}`].enteredByUid = 'someone-else';
    await seed(page, { tournament: t, results, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    await page.locator('select').first().selectOption('1');
    await expect(page.getByText('間違いがあれば主催者に修正を頼んでください')).toBeVisible();
    await expect(page.getByRole('button', { name: '入力を取り消す' })).toHaveCount(0);
  });

  test('次の回戦の結果が入ったら、前の回戦の自分の入力は取り消せない', async ({ page }) => {
    const t = buildTournament();
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    const results = resultsFor(t, [1]);
    results[`1-${myTable.label}`].enteredByUid = 'demo-guest';
    // 次の回戦の結果が 1 卓だけ入っている
    const next = t.data.schedule['2'][0];
    Object.assign(results, resultsFor({ data: { schedule: { 2: [next] } } }, [2]));
    await seed(page, { tournament: t, results, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    await page.locator('select').first().selectOption('1');
    await expect(page.getByRole('heading', { name: `第1回戦 ${myTable.label}卓` })).toBeVisible();
    await expect(page.getByRole('button', { name: '入力を取り消す' })).toHaveCount(0);
  });

  test('次の回戦のタイマーが始まったら、前の回戦の自分の入力は取り消せない', async ({ page }) => {
    const t = buildTournament();
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    const results = resultsFor(t, [1]);
    results[`1-${myTable.label}`].enteredByUid = 'demo-guest';
    t.data.timer = { round: 2, startedAt: Date.now(), pausedAt: null, pausedTotal: 0 };
    await seed(page, { tournament: t, results, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    await page.locator('select').first().selectOption('1');
    await expect(page.getByRole('heading', { name: `第1回戦 ${myTable.label}卓` })).toBeVisible();
    await expect(page.getByRole('button', { name: '入力を取り消す' })).toHaveCount(0);
  });

  test('回戦の全卓がそろっても、次の回戦が始まる前なら自分の入力を取り消せる', async ({ page }) => {
    const t = buildTournament();
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    const results = resultsFor(t, [1]);
    results[`1-${myTable.label}`].enteredByUid = 'demo-guest';
    await seed(page, { tournament: t, results, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    await page.locator('select').first().selectOption('1');
    await expect(page.getByRole('button', { name: '入力を取り消す' })).toBeVisible();
  });

  test('2 人が同点なら、上の着順にする人を選ぶまで保存できない', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    const names = myTable.players.map((id) => NAMES8[Number(id.slice(1)) - 1]);
    await fillScores(page, [30000, 30000, 25000, 15000]);
    await expect(page.locator('.tie-question')).toContainText(`${names[0]}さん・${names[1]}さんが同点です`);
    await expect(page.getByRole('button', { name: '確認して保存' })).toBeDisabled();
    await page.getByRole('button', { name: `${names[1]} を上に` }).click();
    await expect(page.locator('.tie-question')).toHaveCount(0);
    await expect(page.locator('.rank-preview')).toHaveText(['2着', '1着', '3着', '4着']);
    await page.getByRole('button', { name: '確認して保存' }).click();
    await expect(page.locator('.modal .confirm-table tr').first()).toContainText(`1着${names[1]}`);
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('保存しました');
  });

  test('3 人が同点なら、上から順番にタップして着順を決める', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/input`);
    const myTable = t.data.schedule['1'].find((tb) => tb.players.includes('p1'));
    const names = myTable.players.map((id) => NAMES8[Number(id.slice(1)) - 1]);
    await fillScores(page, [30000, 30000, 30000, 10000]);
    await expect(page.locator('.tie-question')).toContainText('3 人が同点です。上の着順から順番にタップしてください（いま 1 番目）');
    await expect(page.locator('.score-form')).not.toContainText('null');
    await page.getByRole('button', { name: `1 番目は ${names[2]}` }).click();
    await expect(page.locator('.tie-question')).toContainText('いま 2 番目');
    await page.getByRole('button', { name: `2 番目は ${names[0]}` }).click();
    await expect(page.locator('.tie-question')).toHaveCount(0);
    await expect(page.locator('.rank-preview')).toHaveText(['2着', '3着', '1着', '4着']);
    // 選び直しもできる
    await page.getByRole('button', { name: '同点の順番を選び直す' }).click();
    await expect(page.locator('.tie-question')).toContainText('いま 1 番目');
  });

  test('参加者は自分の名前を直せて、主催者が設定で直すと主催者の名前が優先される', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, results: resultsFor(t, [1]), organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}`);
    await expect(page.locator('.title-block .muted')).toHaveText('池尻 さん');

    // ほかの人と同じ名前にはできない
    await page.getByRole('button', { name: '自分の名前を直す' }).click();
    await page.getByLabel('新しい名前').fill('山田');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.error')).toContainText('「山田」はほかの人が使っています');

    await page.getByLabel('新しい名前').fill('池尻ひろき');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('名前を直しました');
    await expect(page.locator('.title-block .muted')).toHaveText('池尻ひろき さん');
    // 順位にも反映される
    await page.goto(`/#/t/${t.id}/rank`);
    await expect(page.locator('.rank-name', { hasText: '池尻ひろき' })).toBeVisible();

    // 主催者の設定にも直した名前が出て、保存すると主催者の名前が正になる
    await page.goto(`/#/t/${t.id}/admin/settings`);
    const first = page.locator('.card').filter({ hasText: '参加者の名前' }).locator('input').first();
    await expect(first).toHaveValue('池尻ひろき');
    await first.fill('池尻H');
    await page.getByRole('button', { name: '設定を保存' }).click();
    await expect(page.locator('.toast.ok').last()).toContainText('設定を保存しました');
    await page.goto(`/#/t/${t.id}`);
    await expect(page.locator('.title-block .muted')).toHaveText('池尻H さん');
  });

  test('ルール画面に設定とルール文が出る', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/rules`);
    await expect(page.getByText('25,000 点持ち 30,000 点返し')).toBeVisible();
    await expect(page.getByText('ウマ +30 / +10 / -10 / -30、オカ +20')).toBeVisible();
    await expect(page.getByText('誤ポンは 1000 点供託')).toBeVisible();
  });
});

test.describe('主催者', () => {
  test('予選が終わると決勝卓を成績順で確定できる', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, results: resultsFor(t, [1, 2, 3, 4, 5, 6]), organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin`);

    await expect(page.getByRole('heading', { name: '予選終了！決勝の卓を確定' })).toBeVisible();
    await page.getByRole('button', { name: 'この卓割りで確定' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('決勝の卓を確定しました');

    // 参加者ホームに決勝の卓が出る。上位 4 人が A 卓
    await page.goto(`/#/t/${t.id}/rank`);
    const top4 = await page.locator('.rank-name').evaluateAll((els) => els.slice(0, 4).map((e) => e.textContent));
    await page.getByRole('button', { name: '卓・結果' }).click();
    const finalA = page.locator('.card').filter({ hasText: '第7回戦（決勝）' }).locator('.table-card').first();
    for (const name of top4) await expect(finalA).toContainText(name);
  });

  test('決勝卓の境目で完全に同点の人がいれば、主催者が上の卓にする人を選ぶ', async ({ page }) => {
    // 12 人・予選 1 回 ＋ 決勝。A 卓と B 卓の 2 着は素点もポイントも同じで、3 卓の 1 着の次（4 位）に並ぶ
    const names = ['一郎', '二郎', '三郎', '四郎', '五郎', '六郎', '七郎', '八郎', '九郎', '十郎', '十一郎', '十二郎'];
    const t = buildTournament({ names, rules: { rounds: 2, hasFinal: true } });
    const [tableA, tableB, tableC] = t.data.schedule['1'];
    const results = {
      ...resultsFor({ data: { schedule: { 1: [tableA, tableB] } } }, [1], [40000, 30000, 20000, 10000]),
      ...resultsFor({ data: { schedule: { 1: [tableC] } } }, [1], [40000, 29000, 19000, 12000]),
    };
    const nameOf = (id) => names[Number(id.slice(1)) - 1];
    const [upper, lower] = [nameOf(tableA.players[1]), nameOf(tableB.players[1])];
    await seed(page, { tournament: t, results, organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin`);

    await expect(page.locator('.tie-question').first()).toContainText('完全に同点（4 位）');
    await expect(page.getByRole('button', { name: 'この卓割りで確定' })).toBeDisabled();
    await page.getByRole('button', { name: `${lower} を上の卓に` }).click();
    await expect(page.locator('.tie-question')).toHaveCount(0);
    await page.getByRole('button', { name: 'この卓割りで確定' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('決勝の卓を確定しました');

    // 選んだ人が A 卓、もう 1 人が B 卓。確定後も「順位とずれている」とは言われない
    const cards = page.locator('.card.hero .table-card');
    await expect(cards.nth(0)).toContainText(lower);
    await expect(cards.nth(1)).toContainText(upper);
    await expect(page.getByText('今の順位とずれています')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: '決勝の卓割り（確定済み）' })).toBeVisible();
  });

  test('設定で大会名と開催日を直せる', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin/settings`);
    await expect(page.getByLabel('大会名')).toHaveValue('E2E 大会');
    await page.getByLabel('大会名').fill('第12回 岡田カップ（テスト）');
    await page.getByLabel('開催日').fill('2026-11-01');
    await page.getByRole('button', { name: '設定を保存' }).click();
    await expect(page.locator('.toast.ok').last()).toContainText('設定を保存しました');
    // 主催者トップの「これまでの大会」にも新しい名前で出る
    await page.goto('/#/');
    await expect(page.locator('.list-item').filter({ hasText: '第12回 岡田カップ（テスト）' })).toContainText('2026-11-01');
  });

  test('大会名を空にすると保存できない', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin/settings`);
    await page.getByLabel('大会名').fill('  ');
    await page.getByRole('button', { name: '設定を保存' }).click();
    await expect(page.locator('.toast.error')).toHaveText('大会名を入れてください（例 第11回大会）');
  });

  test('大会名を入力すると大会を削除でき、まちがえた名前では消えない', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, results: resultsFor(t, [1]), organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin/settings`);

    // 名前がちがうと消えない
    page.once('dialog', (dlg) => dlg.accept('ちがう名前'));
    await page.getByRole('button', { name: 'この大会を削除' }).click();
    await expect(page.locator('.toast.error')).toHaveText('大会名が一致しないため、削除しませんでした');

    page.once('dialog', (dlg) => dlg.accept('E2E 大会'));
    await page.getByRole('button', { name: 'この大会を削除' }).click();
    await expect(page.locator('.toast.ok').last()).toHaveText('「E2E 大会」を削除しました');
    // 主催者トップに戻り、一覧から消えている。結果もいっしょに消えている
    await expect(page.locator('.list-item').filter({ hasText: 'E2E 大会' })).toHaveCount(0);
    const left = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)), DEMO_KEY);
    expect(left.tournaments[t.id]).toBeUndefined();
    expect(left.results[t.id]).toBeUndefined();
    // 参加者に配った URL は開けない
    await page.goto(`/#/t/${t.id}`);
    await expect(page.getByText('大会が見つかりませんでした')).toBeVisible();
  });

  test('全回戦が終わると最終結果（決勝卓の着順）とポイントランキングが出る', async ({ page }) => {
    const t = buildTournament();
    // 決勝 A 卓は p1〜p4。北家（p4）がトップ、東家（p1）がラス
    t.data.schedule['7'] = [
      { label: 'A', players: ['p1', 'p2', 'p3', 'p4'] },
      { label: 'B', players: ['p5', 'p6', 'p7', 'p8'] },
    ];
    const results = resultsFor(t, [1, 2, 3, 4, 5, 6]);
    Object.assign(results, resultsFor(t, [7], [10000, 20000, 30000, 40000]));
    await seed(page, { tournament: t, results, me: 'p4' });

    await page.goto(`/#/t/${t.id}`);
    await expect(page.locator('.hero-sub')).toHaveText('全回戦 終了 ・ 最終結果');
    await expect(page.locator('.table-label.place')).toHaveText('優勝');
    await expect(page.getByText(/ポイント順位は \d+ 位/)).toBeVisible();

    await page.getByRole('link', { name: '最終結果・ポイントを見る' }).click();
    // 最初に「最終結果」が開く
    await expect(page.getByRole('button', { name: '最終結果' })).toHaveClass(/on/);
    const names = page.locator('.final-row .rank-name');
    await expect(names.nth(0)).toContainText('鈴木 優勝');
    await expect(names.nth(1)).toContainText('佐藤 準優勝');
    await expect(names.nth(3)).toContainText('池尻 4位');
    await expect(names.nth(4)).toContainText('渡辺 5位');
    await expect(page.locator('.table-divider')).toHaveText(['A卓', 'B卓']);

    // ポイントランキングに切り替えられる。大会終了時点では決勝 A 卓の帯は出さない
    await page.getByRole('button', { name: 'ポイント順位' }).click();
    await expect(page.locator('.rank-row')).toHaveCount(8);
    await expect(page.getByLabel('いつの時点の順位か')).toHaveValue('now');
    await expect(page.getByLabel('いつの時点の順位か').locator('option').first()).toHaveText('現在（大会終了時）');
    await expect(page.locator('.final-line')).toHaveCount(0);

    // 予選 6 回戦終了時に切り替えると、決勝卓を決めた時点の順位と帯が出る
    await page.getByLabel('いつの時点の順位か').selectOption('6');
    await expect(page.locator('.final-line')).toBeVisible();
    // 予選 1 回戦終了時は 1 回戦ぶんのポイントだけ（+60 / +10 / -20 / -50 が 2 人ずつ）
    await page.getByLabel('いつの時点の順位か').selectOption('1');
    await expect(page.locator('.rank-total')).toHaveText(['+60', '+60', '+10', '+10', '-20', '-20', '-50', '-50']);
  });

  test('卓・結果に各卓の着順とポイントが出て、主催者はそこから修正できる', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, results: resultsFor(t, [1]), organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/rank`);
    await page.getByRole('button', { name: '卓・結果' }).click();

    const round1 = page.locator('.card').filter({ hasText: '第1回戦' });
    const tableA = round1.locator('.table-card').first();
    const a = t.data.schedule['1'][0].players.map((id) => NAMES8[Number(id.slice(1)) - 1]);
    // 卓の 1 人目がトップ（40,000 点 → +60）
    await expect(tableA.locator('.table-line').first()).toContainText(`1着${a[0]}`);
    await expect(tableA.locator('.tl-pt')).toHaveText(['+60', '+10', '-20', '-50']);
    await expect(tableA.locator('.tl-score').first()).toHaveText('40.0');

    // 主催者は「修正」から直せる
    await tableA.getByRole('button', { name: '修正' }).click();
    await fillScores(page, [10000, 20000, 30000, 40000]);
    await page.getByRole('button', { name: '確認して上書き' }).click();
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('保存しました');
    await expect(tableA.locator('.table-line').first()).toContainText(`1着${a[3]}`);
    // 入力済みの 1 回戦、今の 2 回戦、これからの 3 回戦で表示が分かれる
    await expect(round1.locator('.badge').first()).toHaveText('入力済');
    await expect(page.locator('.card').filter({ hasText: '第2回戦' }).locator('.badge').first()).toHaveText('対局中');
    await expect(page.locator('.card').filter({ hasText: '第3回戦' }).locator('.badge').first()).toHaveText('これから');
    // まだ結果のない 2 回戦の卓は「入力」ボタン
    await expect(page.locator('.card').filter({ hasText: '第2回戦' }).getByRole('button', { name: '入力' }).first()).toBeVisible();
  });

  test('参加者には修正ボタンが出ない', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, results: resultsFor(t, [1]), me: 'p1' });
    await page.goto(`/#/t/${t.id}/rank`);
    await page.getByRole('button', { name: '卓・結果' }).click();
    await expect(page.locator('.tl-pt').first()).toBeVisible();
    await expect(page.getByRole('button', { name: '修正' })).toHaveCount(0);
  });

  test('主催者が回戦のタイマーを開始すると、会場表示と参加者のホームに残り時間が出る', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-10-09T13:00:00+09:00') });
    const t = buildTournament();
    await seed(page, { tournament: t, organizer: true, me: 'p1' });

    await page.goto(`/#/t/${t.id}/admin`);
    await expect(page.getByRole('heading', { name: '第1回戦の時間' })).toBeVisible();
    await page.getByRole('button', { name: '第1回戦 開始' }).click();
    await expect(page.locator('.js-timer .timer-left')).toHaveText('50:00');

    // 会場表示
    await page.goto(`/#/t/${t.id}/screen`);
    await expect(page.locator('.screen-round')).toHaveText('第1回戦');
    await expect(page.locator('.timer.big .timer-left')).toHaveText('50:00');
    await expect(page.locator('.screen-table')).toHaveCount(2);
    // QR コードはふだん隠しておき、ボタンで出し入れする
    await expect(page.locator('.screen-qr')).toHaveCount(0);
    await page.getByRole('button', { name: 'QR を表示' }).click();
    await expect(page.locator('.screen-qr .qr svg')).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: 'QR を隠す' }).click();
    await expect(page.locator('.screen-qr')).toHaveCount(0);
    // まだ結果がないので、順位の代わりに案内を出す
    await expect(page.locator('.screen-empty')).toHaveText('第1回戦の結果が入ると、ここに順位が出ます');
    await expect(page.locator('.screen-rank-row')).toHaveCount(0);
    // 主催者なら会場表示からもタイマーを操作できる
    await expect(page.getByRole('button', { name: '一時停止' })).toBeVisible();

    // 45 分たつと予告、50 分で時間切れ
    // （QR の読み込みを待つ間も時計は進むので、秒までは決め打ちしない）
    await page.clock.runFor('45:00');
    await expect(page.locator('.timer.big .timer-left')).toHaveText(/^[45]:\d\d$/);
    await expect(page.locator('.timer.big')).toHaveAttribute('data-state', 'warning');
    await page.clock.runFor('05:00');
    await expect(page.locator('.timer.big')).toHaveAttribute('data-state', 'over');
    await expect(page.locator('.timer.big .timer-note')).toHaveText('時間です。現局で終了');

    // 参加者のホームにも残り時間（時間切れ）が出る
    await page.goto(`/#/t/${t.id}`);
    await expect(page.locator('.hero .js-timer')).toHaveAttribute('data-state', 'over');
  });

  test('会場表示は 1 画面に収まり、主催者でなければタイマーの操作ボタンは出ない', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await context.addInitScript(() => localStorage.setItem('majan-force-demo', '1'));
    const page = await context.newPage();
    const names = Array.from({ length: 32 }, (_, i) => `ゲスト${i + 1}`);
    const t = buildTournament({ names });
    await seed(page, { tournament: t, results: resultsFor(t, [1]), me: 'p1' });
    await page.goto(`/#/t/${t.id}/screen`);
    await expect(page.locator('.screen-rank-row')).toHaveCount(32);
    // 名前は上位 8 人まで。それより下は順位とポイントだけ
    await expect(page.locator('.screen-rank-name:not(.hidden-name)')).toHaveCount(8);
    await expect(page.locator('.screen-rank-name.hidden-name')).toHaveCount(24);
    await expect(page.locator('.screen-rank-name.hidden-name').first()).toHaveText('');
    // 音はボタンで何度でもオン・オフできる
    const sound = page.getByRole('button', { name: /^音 / });
    await expect(sound).toHaveText('音 オフ');
    await sound.click();
    await expect(sound).toHaveText('音 オン');
    await sound.click();
    await expect(sound).toHaveText('音 オフ');
    // スクロールせずに全員の順位が見える
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight)).toBe(true);
    await expect(page.locator('.screen-rank-row').last()).toBeInViewport();
    await expect(page.getByRole('button', { name: /開始/ })).toHaveCount(0);
    await context.close();
  });

  test('前の回戦のタイマーは、会場表示に残らない', async ({ page }) => {
    const t = buildTournament();
    // 第1回戦のタイマーが残ったまま、第1回戦の結果がそろって第2回戦になった
    t.data.timer = { round: 1, startedAt: Date.now() - 60 * 60000, pausedAt: null, pausedTotal: 0 };
    await seed(page, { tournament: t, results: resultsFor(t, [1]), organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/screen`);
    await expect(page.locator('.screen-round')).toHaveText('第2回戦');
    await expect(page.locator('.timer.big')).toHaveAttribute('data-state', 'idle');
    await expect(page.locator('.timer.big .timer-note')).toHaveText('開始前');
    await expect(page.getByRole('button', { name: '第2回戦 開始' })).toBeVisible();
  });

  test('タイマーのリセットは確認してから開始前に戻す', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin`);
    await page.getByRole('button', { name: '第1回戦 開始' }).click();
    page.once('dialog', (dlg) => dlg.accept());
    await page.getByRole('button', { name: 'リセット' }).click();
    await expect(page.locator('.toast.ok').last()).toHaveText('タイマーを開始前の状態に戻しました');
    await expect(page.getByRole('button', { name: '第1回戦 開始' })).toBeVisible();
  });

  test('タイマーは一時停止・再開できる', async ({ page }) => {
    await page.clock.install({ time: new Date('2026-10-09T13:00:00+09:00') });
    const t = buildTournament();
    await seed(page, { tournament: t, organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin`);
    await expect(page.getByRole('button', { name: '第1回戦 開始' })).toBeVisible();
    // 画面が出てから時計を止め、runFor で進めた分だけ進むようにする（テストの重さで秒がずれないように）
    await page.clock.pauseAt(new Date('2026-10-09T13:00:05+09:00'));
    await page.getByRole('button', { name: '第1回戦 開始' }).click();
    await page.clock.runFor('10:00');
    await page.getByRole('button', { name: '一時停止' }).click();
    await expect(page.locator('.js-timer')).toHaveAttribute('data-state', 'paused');
    await page.clock.runFor('10:00');
    await expect(page.locator('.js-timer .timer-left')).toHaveText('40:00');
    await page.getByRole('button', { name: '再開' }).click();
    await page.clock.runFor('01:00');
    await expect(page.locator('.js-timer .timer-left')).toHaveText('39:00');
  });

  test('主催者は結果を修正でき、ポイントが再計算される', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, results: resultsFor(t, [1]), organizer: true, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin`);
    await page.locator('.card').filter({ hasText: '第1回戦' }).locator('.table-card').first().click();
    await expect(page.getByRole('heading', { name: '現在の結果' })).toBeVisible();
    await fillScores(page, [10000, 20000, 30000, 40000]);
    await page.getByRole('button', { name: '確認して上書き' }).click();
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('保存しました');
    const first = t.data.schedule['1'][0].players;
    const lastSeatName = NAMES8[Number(first[3].slice(1)) - 1];
    await expect(page.locator('.card').filter({ hasText: '第1回戦' }).locator('.table-card').first()).toContainText(`${lastSeatName}+60`);
  });

  test('参加者は主催者画面を開けない', async ({ page }) => {
    const t = buildTournament();
    await seed(page, { tournament: t, me: 'p1' });
    await page.goto(`/#/t/${t.id}/admin`);
    await expect(page.getByText('この画面は大会を作った主催者だけが使えます。')).toBeVisible();
  });
});

test.describe('精算', () => {
  test('場代とチップがそろうと支払い額が確定し、金額を隠せる', async ({ page }) => {
    const t = buildTournament();
    const all = [1, 2, 3, 4, 5, 6];
    // 決勝卓も作っておく
    t.data.schedule['7'] = [
      { label: 'A', players: ['p1', 'p2', 'p3', 'p4'] },
      { label: 'B', players: ['p5', 'p6', 'p7', 'p8'] },
    ];
    const chips = { p1: 5, p2: -2, p3: 0, p4: 1, p5: -3, p6: 2, p7: -1 };
    await seed(page, { tournament: t, results: resultsFor(t, [...all, 7]), chips, organizer: true, me: 'p1' });

    await page.goto(`/#/t/${t.id}/settle`);
    await expect(page.getByText('未入力: 渡辺')).toBeVisible();
    await expect(page.getByText('主催者の場代入力を待っています。')).toBeVisible();

    // 主催者が場代を入れる（50000 ÷ 8 = 6250 → 6300 円）
    await page.goto(`/#/t/${t.id}/admin/settle`);
    await page.getByPlaceholder('例 48000').fill('50000');
    await page.getByRole('button', { name: '保存', exact: true }).click();
    await expect(page.locator('.toast.ok')).toHaveText('場代を保存しました');
    await expect(page.getByRole('button', { name: '精算を確定する' })).toBeDisabled();

    // 渡辺さんがチップを入れる（-2 枚で合計 0）
    await page.evaluate(() => localStorage.setItem('majan-me-t1', 'p8'));
    await page.goto(`/#/t/${t.id}/settle`);
    await page.reload();
    await page.getByRole('button', { name: '−' }).click();
    await page.getByRole('button', { name: '−' }).click();
    await expect(page.locator('.chip-count')).toHaveText('-2');
    await page.getByRole('button', { name: '保存する' }).click();
    await expect(page.locator('.toast.ok')).toHaveText('チップ枚数を保存しました');
    await expect(page.getByRole('heading', { name: '精算額', exact: true })).toBeVisible();
    await expect(page.getByText('1 人 6,300 円')).toBeVisible();
    // 全員そろったらチップの入力状況は出さない
    await expect(page.getByRole('heading', { name: 'チップの入力状況' })).toHaveCount(0);
    // 自分のチップ枚数は 1 行に小さくなり、「直す」で入力欄が開く
    await expect(page.locator('.my-chip-compact')).toContainText('あなたのチップ -2 枚');
    await expect(page.locator('.chip-count')).toHaveCount(0);
    await page.getByRole('button', { name: '直す' }).click();
    await expect(page.locator('.chip-count')).toHaveText('-2');
    await page.getByRole('button', { name: /保存する/ }).click();
    await expect(page.locator('.my-chip-compact')).toBeVisible();

    // 合計は「場代の合計（切り上げ分を含む）」だけマイナスになる
    const amounts = await page.locator('.settle-table td:last-child').evaluateAll((els) =>
      els.map((e) => Number(e.textContent.replace(/[^0-9−+]/g, '').replace('−', '-'))),
    );
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(-6300 * 8);

    // 金額を隠す
    await page.getByRole('button', { name: '金額を隠す' }).click();
    await expect(page.locator('.my-amount strong')).toHaveText('＊＊＊');
    await page.getByRole('button', { name: '金額を表示' }).click();

    // 主催者が確定すると入力が締め切られる
    await page.evaluate(() => localStorage.setItem('majan-me-t1', 'p1'));
    await page.goto(`/#/t/${t.id}/admin/settle`);
    await page.getByRole('button', { name: '精算を確定する' }).click();
    await expect(page.locator('.toast.ok').last()).toHaveText('精算を確定しました');
    await page.goto(`/#/t/${t.id}/input`);
    await expect(page.getByText('精算が確定したため、入力は締め切りました。')).toBeVisible();
  });

  test('場代を事前徴収済みにすると、場代なしで精算が確定する', async ({ page }) => {
    const t = buildTournament({ rules: { feeMode: 'prepaid' } });
    t.data.schedule['7'] = [
      { label: 'A', players: ['p1', 'p2', 'p3', 'p4'] },
      { label: 'B', players: ['p5', 'p6', 'p7', 'p8'] },
    ];
    const chips = { p1: 5, p2: -2, p3: 0, p4: 1, p5: -3, p6: 2, p7: -1, p8: -2 };
    await seed(page, { tournament: t, results: resultsFor(t, [1, 2, 3, 4, 5, 6, 7]), chips, organizer: true, me: 'p1' });

    await page.goto(`/#/t/${t.id}/settle`);
    await expect(page.getByRole('heading', { name: '精算額', exact: true })).toBeVisible();
    await expect(page.getByText('場代は事前に徴収済みのため、精算には含めていません')).toBeVisible();
    // 場代を引かないので、全員の合計はちょうど 0 円
    const amounts = await page.locator('.settle-table td:last-child').evaluateAll((els) =>
      els.map((e) => Number(e.textContent.replace(/[^0-9−+]/g, '').replace('−', '-'))),
    );
    expect(amounts.reduce((a, b) => a + b, 0)).toBe(0);

    await page.goto(`/#/t/${t.id}/admin/settle`);
    await expect(page.getByPlaceholder('例 48000')).toHaveCount(0);
    // 主催者のチップ一覧は、全員そろったらたたんである
    await expect(page.getByText('全員の入力がそろいました（合計 0 枚）')).toBeVisible();
    await expect(page.locator('.settle-table input').first()).toBeHidden();
    await page.getByText('チップ枚数を見る・直す').click();
    await expect(page.locator('.settle-table input').first()).toBeVisible();
    await expect(page.getByRole('button', { name: '精算を確定する' })).toBeEnabled();

    // 主催者が「精算で割り勘」に戻すと場代の入力が必要になる
    await page.getByRole('button', { name: '精算で割り勘' }).click();
    await expect(page.getByPlaceholder('例 48000')).toBeVisible();
    await expect(page.getByRole('button', { name: '精算を確定する' })).toBeDisabled();
  });

  test('主催者は結果をマークダウンでダウンロードできる', async ({ page }) => {
    const t = buildTournament();
    t.data.schedule['7'] = [
      { label: 'A', players: ['p1', 'p2', 'p3', 'p4'] },
      { label: 'B', players: ['p5', 'p6', 'p7', 'p8'] },
    ];
    const results = { ...resultsFor(t, [1, 2, 3, 4, 5, 6]), ...resultsFor(t, [7], [10000, 20000, 30000, 40000]) };
    await seed(page, { tournament: t, results, chips: { p1: 2, p2: -2 }, organizer: true, me: 'p1' });

    // 全回戦が終わると進行タブから案内が出る
    await page.goto(`/#/t/${t.id}/admin`);
    await page.getByRole('link', { name: '精算・結果の書き出しへ' }).click();
    await expect(page.getByRole('heading', { name: '結果を書き出す（マークダウン）' })).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'ファイルをダウンロード' }).click(),
    ]);
    expect(download.suggestedFilename()).toBe('E2E_大会_結果.md');
    const text = await (await download.createReadStream()).toArray().then((chunks) => Buffer.concat(chunks).toString('utf8'));
    expect(text).toContain('# E2E 大会 結果');
    expect(text).toContain('## 最終結果');
    expect(text).toContain('| 優勝 | 鈴木 | A卓 | 1着 |');
    expect(text).toContain('| チップ枚数 | +2 | -2 |');

    // 画面でも中身を確認できる
    await page.getByText('中身を見る').click();
    await expect(page.locator('.md-preview')).toContainText('## ポイントランキング・精算');
  });
});
