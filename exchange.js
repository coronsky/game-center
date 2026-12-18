// Coron & Moon ゲームセンター：こうかんじょ（共通コインの使い道：ワンコ図鑑ガチャ・バッジ・称号）
// トップページ（index.html）だけが読み込む。共通コイン(coin)のみ使用。現金・有料通貨とは無関係。
// 保存：mcgc_x（図鑑・バッジ・称号・統計・連続ログイン）。コイン残高は mcgc_p（既存）。
(()=>{
'use strict';
const H=window.MC_HOST; if(!H) return;
const XK='mcgc_x';

// ---- 商品表（価格などはここだけで管理。ゲーム内には書かない）----
const PRODUCTS={
  gacha1 :{name:'ガチャ1回',  price:50,  enabled:true},
  gacha10:{name:'ガチャ10回', price:450, enabled:true},   // R以上1枚確定
  // 以下は将来用（素材や各ゲームへの組み込みが必要なため、いまは非表示）
  jukeSong:{name:'ジュークの曲',price:80,enabled:true},   // ジュークボックスで曲を1つ解放
  hintTicket:{name:'ヒント券',price:30,enabled:false},
  bgmPack   :{name:'BGMパック',price:300,enabled:false},
  dressup   :{name:'きせかえ',price:200,enabled:false},
  themePack :{name:'限定テーマ',price:500,enabled:false}
};
const RATES={N:80,R:16,SR:4}, REFUND={N:10,R:20,SR:40}, RNAME={N:'ノーマル',R:'レア',SR:'スーパーレア'};

// ---- 図鑑カード（cards/cNNN.webp。番号は固定。画像ができたものから追加していく）----
// 追加するときは下の配列に1行足して、cards/cNNN.webp(768x960) と cards/tNNN.webp(320x400) を置くだけ。
const TOTAL=99;
const CARD_DEFS=[
 ['001','ボールをくわえて','N','トイプードル','ブラック','賢くて運動が得意。ボール遊びが大好きな人気の犬種です。'],
 ['002','カフェのバンダナ','N','トイプードル','レッド','赤茶色の巻き毛がチャームポイント。人なつっこくて元気な子が多い犬種です。'],
 ['003','ひなたぼっこ','N','トイプードル','ブラウン','窓辺の日だまりでごきげん。トイプードルは、大きなスタンダード・プードルを小さくした犬種です。'],
 ['004','落ち葉のさんぽ','N','トイプードル','シルバー','銀色がかった灰色の毛。成長とともに色がうすくなる子もいます。'],
 ['005','お花のにおい','N','トイプードル','クリーム','やわらかいクリーム色の巻き毛。お花のにおいをくんくん。'],
 ['006','雨の日のおすわり','N','トイプードル','ホワイト','黄色い長靴とかさで、雨の日もごきげん。白いくるくるの毛が目印です。'],
 ['007','ふかふかお昼寝','N','チワワ','ロングコートのクリーム','とても小さな体で人気の犬種です。長い毛のロングコートの子もいます。'],
 ['008','毛布ぐるぐる','N','チワワ','ブラック＆タン','毛布にくるまってぬくぬく。短い毛のスムースコートの子です。'],
 ['009','セーターでさんぽ','N','チワワ','チョコレート','メキシコ原産。小さな体でも元気いっぱいに歩きます。'],
 ['010','桜とリボン','N','チワワ','レッド＆ホワイト','桜の花びらの中でにっこり。毛色は、クリーム、チョコ、ブラック＆タンなどたくさんあります。'],
 ['011','落ち葉のにおいかぎ','N','ミニチュア・ダックスフンド','クリーム（ロング）','落ち葉の上でくんくん。長い胴と短い足がダックスのチャームポイント。毛色は、レッド、ブラック＆タン、ダップルなどたくさんあります。'],
 ['012','ソファでごろん','N','ミニチュア・ダックスフンド','ブラック＆タン（スムース）','ソファの上で長い体をのばしてのんびり。短い毛でつやつやなのがスムースタイプです。'],
 ['013','ピクニックでおやつ待ち','N','ミニチュア・ダックスフンド','レッド（ワイヤーヘア）','バンダナをつけておやつを待つ、ちょっとおヒゲのワイヤーヘア。かたくて太めの毛が特徴です。'],
 ['014','霧の朝さんぽ','N','ミニチュア・ダックスフンド','ダップル','朝の霧の小道を元気におさんぽ。まだら模様のダップルは、1匹ずつ模様がちがいます。'],
 ['015','草原のえがお','N','ポメラニアン','オレンジ','草原で満面の笑顔。ふわふわの毛とキツネのような顔が人気の小さな犬です。'],
 ['016','風にふわふわ','N','ポメラニアン','クリーム','ふわふわの毛が風になびきます。毛が多いので、ブラッシングが大切です。'],
 ['017','雪の朝','N','ポメラニアン','ブラック','雪の朝にまっ白な息。寒さに強いふさふさの二重毛を持っています。'],
 ['018','ベンチで遠くをながめる','N','ポメラニアン','ウルフセーブル','ベンチの上で遠くを見つめます。灰色がかった野生的な毛色で、おおかみのような色合いからこう呼ばれます。'],
 ['019','風鈴のえんがわ','N','柴犬','赤','風鈴の音が聞こえる夏のえんがわで、にっこり。赤柴は日本でいちばん多い毛色です。'],
 ['020','もみじの中でりりしく','N','柴犬','黒（黒柴）','まっ赤なもみじの中でりりしく立つ黒柴。黒い体に、まゆげと胸元の白い模様がチャームポイントです。'],
 ['021','黄金色の田んぼ道','N','柴犬','ごま','黄金色の田んぼ道をごきげんに歩きます。黒い毛がまざった、ごま柴はしぶい毛色です。'],
 ['022','雪ふる庭のきらきら','N','柴犬','白','雪がふる庭で、まっ白な毛がきらきら。白柴は赤柴にくらべて数が少ないめずらしい毛色です。'],
 ['023','窓辺のにっこり','N','ミニチュア・シュナウザー','ソルト＆ペッパー','窓辺で、ひげがりっぱな笑顔。灰色にまざった塩こしょうのような毛色が一番人気です。'],
 ['024','ソファでくつろぎタイム','N','ミニチュア・シュナウザー','ブラック＆シルバー','ソファでくつろぐおじさん顔のシュナウザー。黒い体に、銀色のひげとまゆげが目立ちます。'],
 ['025','木かげでひとやすみ','N','ミニチュア・シュナウザー','ホワイト','ベンチの下で木かげ休憩。まっ白な毛はお手入れをこまめにするときれいに保てます。'],
 ['026','ブランケットでぐっすり','N','フレンチ・ブルドッグ','ブリンドル','ふわふわのブランケットでぐっすり。とら模様のようなブリンドルは、フレンチブルの代表的な毛色です。'],
 ['027','おやつ、まだかな？','N','フレンチ・ブルドッグ','フォーン','おやつを前に大よろこび。大きな耳と表情ゆたかな顔が愛されています。'],
 ['028','ひとなつっこい笑顔','N','フレンチ・ブルドッグ','パイド','白と黒のぶち模様のパイド。首をかしげるしぐさがかわいい、人なつっこい性格です。'],
 ['029','丘をぴょんぴょん','N','コーギー','レッド＆ホワイト','丘の上を、短い足でぴょんぴょん走ります。レッド＆ホワイトは一番よく見るコーギーの毛色です。'],
 ['030','日ざしのなかでおすまし','N','コーギー','トライカラー','黒・茶・白の3色がそろったトライカラー。顔のまゆ模様が個性的です。'],
 ['031','夕やけのおさんぽ','N','コーギー','レッド＆ホワイト','夕やけの川べりをのんびりおさんぽ。コーギーは元気いっぱいに歩くのが大好きです。'],
 ['032','草のにおいをくんくん','N','ビーグル','トライカラー','草原でにおいを追いかけます。鼻がとてもよく利く、もともとは猟犬です。'],
 ['033','並木道をぱたぱた','N','ビーグル','レモン＆ホワイト','耳をぱたぱたさせて並木道を走ります。うすいクリーム色のレモンはめずらしい毛色です。'],
 ['034','おもちゃをくわえて','N','ビーグル','タン＆ホワイト','おきにいりの骨のぬいぐるみをくわえて、ごきげん。遊ぶのが大好きな元気な犬です。'],
 ['035','まどべの日ざしでうとうと','N','キャバリア','ブレンハイム','まどべの日ざしでうとうと。白地に茶色の模様が入ったブレンハイムは、キャバリアの代表的な毛色です。'],
 ['036','絵本のそばでのんびり','N','キャバリア','トライカラー','絵本のそばでくつろぎます。黒・白・茶の3色で、ふわふわの長い耳がチャームポイントです。'],
 ['037','ティータイムですまし顔','N','キャバリア','ルビー','お茶の時間にすまし顔。全身が赤茶色のルビーは、キャバリアの中でも数が少ない毛色です。'],
 ['038','ベッドでまんまる','N','MIX犬（チワワ×トイプードル）','クリーム','ふかふかのベッドでまるくなります。チワワとトイプードルのMIXは「チワプー」と呼ばれます。'],
 ['039','落ち葉の道のおさんぽ','N','MIX犬（ミニチュア・ダックス×チワワ）','ブラウン','落ち葉の道をごきげんにおさんぽ。ダックスとチワワのMIXは「チワックス」と呼ばれます。'],
 ['040','花かんむりでおめかし','N','MIX犬（マルチーズ×トイプードル）','グレージュ','花かんむりをつけておめかし。マルチーズとトイプードルのMIXは「マルプー」と呼ばれます。'],
 ['041','毛布からひょっこり','N','MIX犬（ポメラニアン×チワワ）','オレンジ','毛布から顔だけ出してにっこり。ポメラニアンとチワワのMIXは「ポメチー」と呼ばれます。'],
 ['042','えんがわでのんびり','N','MIX犬（柴犬MIX）','赤茶','えんがわでお花を見ながらのんびり。柴犬の血をひいた、あたたかい色合いのMIXです。'],
 ['043','窓辺のリボンおすわり','N','ヨークシャー・テリア','ゴールド＆スチールブルー','チェックのリボンをつけて窓辺におすわり。ゴールドとスチールブルーの毛色は、ヨークシャー・テリアの特徴です。'],
 ['044','水たまりをのぞく','N','ヨークシャー・テリア','ゴールド＆スチールブルー','雨あがりの水たまりに、自分の顔がうつってびっくり。好奇心いっぱいの小さな犬です。'],
 ['045','草原でみみぴん','N','パピヨン','ホワイト＆ブラウン','大きな耳をぴんと立てます。名前はフランス語で「ちょうちょ」という意味です。'],
 ['046','夕やけにほっこり','N','パピヨン','トライカラー','夕やけの中をおさんぽ。白・黒・茶の3色がそろった毛色です。'],
 ['047','ソファでお昼寝','N','シーズー','ブラック＆ホワイト','ソファでぐっすりお昼寝。シーズーは「ししのような犬」という意味で、長くてやわらかい毛が特徴です。'],
 ['048','リボンで首をかしげる','N','シーズー','ゴールド＆ホワイト','リボンをつけて首をかしげるおめかし姿。人なつっこくて、甘えん坊な性格です。'],
 ['049','赤いセーターの冬さんぽ','N','ミニチュア・ピンシャー','ブラック＆タン','赤いセーターで雪の道をお散歩。細くて引きしまった体で、寒がりなので冬は服が活躍します。'],
 ['050','朝日できりっと','N','ミニチュア・ピンシャー','レッド','朝日の中できりっとおすわり。つやのある短い毛と、ぴんと立った耳が自慢です。'],
 ['051','ボールにジャンプ','N','ジャック・ラッセル・テリア','ホワイト＆ブラウン','ボールを追いかけて大ジャンプ。とても元気で、運動が大好きなテリアです。'],
 ['052','どろんこの笑顔','N','ジャック・ラッセル・テリア','トライカラー','水たまりでどろんこになっても大満足。遊ぶことなら何でもこいの元気者です。'],
 ['053','ひなたでうとうと','N','パグ','フォーン','ひなたぼっこでうとうと。しわの多い顔と、くるんとした目がかわいいパグです。'],
 ['054','おやつをじっと見つめる','N','パグ','ブラック','おやつを前に、うるうるした目で困り顔。黒いパグはフォーンにくらべて少しめずらしい毛色です。'],
 ['055','帽子とスカーフの秋','N','ボストン・テリア','ブラック＆ホワイト','ハンチング帽とスカーフでおしゃれにお散歩。タキシードを着たような白黒模様から、紳士とも呼ばれます。'],
 ['056','ソファからひょっこり','N','ボストン・テリア','ブリンドル＆ホワイト','ソファの背もたれから、にっこり顔をのぞかせます。ぴんと立った大きな耳が特徴です。'],
 ['057','毛布にくるまる冬の朝','N','イタリアン・グレーハウンド','ブルー（グレー）','寒い冬の朝、毛布にくるまってぬくぬく。細い体で寒がりなので、あたたかい毛布が大好きです。'],
 ['058','草原をかけぬける','N','イタリアン・グレーハウンド','フォーン','しなやかな足で草原をかけぬけます。小さくても足が速く、走るのが得意な犬です。'],
 ['059','風になびく丘の上','N','シェットランド・シープドッグ','セーブル＆ホワイト','丘の上で、風にたっぷりの毛がなびきます。かしこくて、もともとは牧羊犬です。'],
 ['060','秋の森でおすわり','N','シェットランド・シープドッグ','ブルーマール','紅葉の森でおすわり。灰青色にまだら模様が入ったブルーマールは、シェルティの中でも人気の毛色です。'],
 ['061','桜のじゅうたん','R','コロン＆ムーン','','引けたらラッキー！なかなか出会えないレアカード。抱っこが好きなコロンと、元気いっぱいのムーンが桜の中で並んでいます。'],
 ['062','夏の海辺','R','コロン＆ムーン','','レアカードをゲット！甘えん坊のコロンと暴れん坊のムーン。夏の海辺を引けたら、うれしい一枚です。'],
 ['063','どんぐり見つけた','R','コロン＆ムーン','','めずらしいレアカード。秋の紅葉のうえに、暴れん坊のムーンと甘えん坊のコロン。ひけたらラッキーです。'],
 ['064','雪だるまとマフラー','R','コロン＆ムーン','','めったに出ないレアの一枚。白いムーンは雪と見分けがつきにくいかも。引けたら今日はいい日です。'],
 ['065','ハロウィンの夜','R','コロン＆ムーン','','なかなか出ないレアカード。ムーンはムーンザウルスに変身しそうな勢い、コロンは甘えん坊の顔。引けたらラッキーです。'],
 ['066','クリスマスのふたり','R','コロン＆ムーン','','引けたらラッキーなレアカード。人が好きなコロンと、暴れん坊のムーンがクリスマスに寄り添います。'],
 ['067','初もうで','R','コロン＆ムーン','','なかなか見られないレアカード。着物姿の、人が好きなコロンと暴れん坊のムーン。引けたら縁起がよさそうです。'],
 ['068','温泉のえんがわ','R','コロン＆ムーン','','めずらしいレアの一枚。抱っこが大好きなコロンと、ときどきムーンザウルスになるムーン。ひけたらラッキーです。'],
 ['069','もみじの湖畔','R','ゴールデン・レトリバー','ゴールド','ボールをくわえて得意顔。持ってくる遊びが大好きな犬種です。'],
 ['070','お花畑のえがお','R','ゴールデン・レトリバー','クリーム色がかったゴールド','ふさふさの長い毛とやさしい笑顔が魅力。人にも他の犬にも穏やかです。'],
 ['071','水しぶきダッシュ','R','ラブラドール・レトリバー','イエロー','水が大好きで泳ぎが得意。水をはじく毛をもっています。'],
 ['072','森でふりむく','R','ラブラドール・レトリバー','チョコレート','ラブラドールの毛色は、ブラック・イエロー・チョコレートが基本です。'],
 ['073','雪とボール','R','ラブラドール・レトリバー','ブラック','ボールを追いかけて雪の中をダッシュ。盲導犬としても活躍している犬種です。'],
 ['074','フリスビーキャッチ','R','ボーダー・コリー','ブラック＆ホワイト','牧羊犬として働いてきた、とても賢くて運動が得意な犬種です。'],
 ['075','夕やけの丘','R','ボーダー・コリー','ブラック＆ホワイト','羊を見つめて動かす、集中したまなざしが特徴です。'],
 ['076','キャンプでジャンプ','R','ミニチュア・オーストラリアン・シェパード','ブルーマール','まだらもようの毛色を「マール」と呼びます。元気いっぱいの牧羊犬の仲間です。'],
 ['077','草原をダッシュ','R','ミニチュア・オーストラリアン・シェパード','レッドトライ','赤茶・白・タン（茶）の3色がそろった毛色。走るのが大好きです。'],
 ['078','雪の森のぼうけん','R','シベリアン・ハスキー','グレー＆ホワイト','二重の毛で寒さに強く、雪の中が大好きな犬です。'],
 ['079','雪ふる夜道','R','シベリアン・ハスキー','ブラック＆ホワイト（ブルーアイ）','長い距離を走る力があるそり犬の仲間。ひとなつっこい性格です。'],
 ['080','雪原スマイル','R','サモエド','ホワイト','口の端が上がったやさしい笑顔「サモエドスマイル」で人気の犬です。'],
 ['081','桜の木の下','R','サモエド','ホワイト','ふわふわの白い毛は二重構造。寒い地方で人と暮らしてきた犬です。'],
 ['082','紅葉の石段','R','秋田犬','赤（白い毛が混ざる）','どっしりした体つきで、飼い主さんにはやさしく寄りそう日本の犬です。'],
 ['083','雪の庭でおすわり','R','秋田犬','白','秋田犬の毛色は、赤・虎毛・白などがあります。'],
 ['084','秋のスカーフ','R','スタンダード・プードル','ブラック','プードルでいちばん大きいサイズ。もとは水辺の猟で活躍した犬です。'],
 ['085','湖のほとりで','R','スタンダード・プードル','シルバー','プードルの毛色は、シルバー・ブラック・ホワイト・アプリコットなどいろいろです。'],
 ['086','牧場の草原','R','バーニーズ・マウンテン・ドッグ','トライカラー（黒・白・茶）','スイス生まれの大型犬。農場で荷車を引く仕事をしていた、穏やかな犬です。'],
 ['087','カフェのテラス席','R','ビション・フリーゼ','ホワイト','「フリーゼ」は巻き毛という意味。まるいふわふわの毛が魅力です。'],
 ['088','公園ダッシュ','R','ダルメシアン','白地に黒い斑点','子犬のころは真っ白で、大きくなると黒い斑点があらわれます。'],
 ['089','お花畑でふわふわ','R','アメリカン・コッカー・スパニエル','バフ','ふわふわの長い耳が目印。もとは鳥の猟で活躍した犬種です。'],
 ['090','ソファでどっしり','R','ブルドッグ','ホワイト＆ブリンドル','シワのある顔とどっしりした体。見た目によらず人なつっこい犬です。'],
 ['091','王さまとお姫さま','SR','コロン＆ムーン','',   'ごくまれにしか出ないスーパーレア！王冠とマントのスペシャルな一枚。引けたら大ラッキーです。'],
 ['092','虹の橋のたもと','SR','コロン＆ムーン','',     '出会えるのはごくまれなスーパーレア。虹と花々の特別な世界で、コロンとムーンが寄り添います。ひけたら大ラッキー。'],
 ['093','星空と流れ星','SR','コロン＆ムーン','',       'めったに出ないスーパーレア。流れ星の夜空に、抱っこ好きのコロンと元気なムーン。引けたら願いがかないそうな大ラッキーです。'],
 ['094','ひかりの輪','SR','コロン＆ムーン','',         'なかなか出ない特別なスーパーレア。光の輪の中の、甘えん坊のコロンと暴れん坊のムーン。引けたらラッキーです。'],
 ['095','オーロラの雪原','SR','シベリアン・ハスキー','グレー＆ホワイト（ブルーアイ）','寒い地方でそりを引いてきた犬。青い目の子もいますが、目の色は一頭ずつちがいます。'],
 ['096','光の白い森','SR','サモエド','ホワイト','ふわふわの白い毛と、口の端が上がった「サモエドスマイル」がトレードマーク。'],
 ['097','夕やけの鳥居','SR','秋田犬','赤（白い毛が混ざる）','秋田県原産の大きな日本犬。くるんと巻いたしっぽが目印で、忠犬ハチ公も秋田犬です。'],
 ['098','夕暮れの海辺','SR','ゴールデン・レトリバー','ゴールド','人なつっこくて穏やか。水辺で獲物を回収する猟犬として生まれ、いまは家庭犬や介助犬としても活躍しています。'],
 ['099','雪の森のひかり','SR','ホワイト・スイス・シェパード','ホワイト','真っ白な毛のシェパード。賢くて穏やか、家族思いな犬です。'],
 ['100','湖畔の朝','SR','ニューファンドランド','ブラック','カナダのニューファンドランド島の原産。泳ぎが得意な大型犬で、水難救助犬としても知られています。']
];
// 表示順：ビション(087)は外して99枚に。コロン＆ムーンのカードは最後（No.88〜99）へ。IDは変えない（セーブ保護）
const _D=CARD_DEFS.filter(d=>d[0]!=='087'); const _O=_D.filter(d=>d[3]!=='コロン＆ムーン').concat(_D.filter(d=>d[3]==='コロン＆ムーン'));
const BREED_TV={
"トイプードル": "水辺で獲物を拾う猟犬がルーツ。名前は「水をはねる」という意味の言葉から。あのカットは、泳ぎやすく体を冷やさないための工夫でした。",
"チワワ": "名前の由来はメキシコのチワワ州。とても小さな体で人気の犬種です。こんなに小さくても、気持ちはとても大きいです。",
"ミニチュア・ダックスフンド": "ドイツ生まれ。名前は「アナグマの犬」という意味です。長い胴と短い足は、アナグマの巣穴にもぐるための体つきです。",
"ポメラニアン": "名前はポメラニア地方から。むかしはもっと大きな犬でしたが、ヴィクトリア女王に愛され、小さな姿になっていきました。",
"柴犬": "日本生まれの天然記念物。「柴」の由来には、小さいという意味、茂みを走るから、枯れ柴の色だから、など諸説あります。",
"ミニチュア・シュナウザー": "ドイツ生まれ。名前はドイツ語の「鼻先」から。りっぱなヒゲがトレードマークで、もとはネズミ捕りが得意でした。",
"フレンチ・ブルドッグ": "名前はフランスですが、はじまりはイギリスの小さなブルドッグ。レース職人といっしょに海をわたり、フランスで大人気になりました。",
"コーギー": "ウェールズ生まれの牧牛犬。牛のかかとをかんで追いかけるので、低い体が役立ちました。エリザベス女王が長年愛したことでも有名です。",
"ビーグル": "イギリス生まれで、ウサギ狩りに使われた嗅覚のするどい猟犬。スヌーピーのモデルとしても知られています。",
"キャバリア": "正式名は「キャバリア・キング・チャールズ・スパニエル」。17世紀のイギリス王チャールズ2世が愛したことから、この名前になりました。",
"MIX犬（チワワ×トイプードル）": "チワワとトイプードルのミックスで「チワプー」。見た目も性格も、一匹ずつちがうところが魅力です。",
"MIX犬（ミニチュア・ダックス×チワワ）": "ダックスとチワワのミックス。両方の犬種のいいところがどう出るかは、一匹ずつちがいます。",
"MIX犬（マルチーズ×トイプードル）": "マルチーズとトイプードルのミックスで「マルプー」。ふわふわの毛なみが人気のかけ合わせです。",
"MIX犬（ポメラニアン×チワワ）": "ポメラニアンとチワワのミックス。小さな体に、ふたつの犬種の魅力がつまっています。",
"MIX犬（柴犬MIX）": "柴犬の血を引くミックス犬。どんな姿になるかは一匹ずつちがい、それがミックスの楽しさです。",
"ヨークシャー・テリア": "イギリスのヨークシャー地方生まれ。もとは工場や鉱山でネズミを捕まえる働き者でしたが、のちに貴婦人たちの愛玩犬になりました。",
"パピヨン": "名前はフランス語で「蝶」。ぴんと立った大きな耳が、蝶の羽のように見えるからです。",
"シーズー": "名前は「獅子」の意味。小さなライオンとして、むかしの宮廷で大切にされていました。",
"ミニチュア・ピンシャー": "ドイツ生まれ。ドーベルマンの小型版と思われがちですが、じつはピンシャー系のほうが古い犬種です。",
"ジャック・ラッセル・テリア": "19世紀のイギリスの牧師、ジョン（愛称ジャック）・ラッセルが、キツネ狩りのために作り出した犬種です。",
"パグ": "中国生まれ。ヨーロッパでは王家や貴族に愛されました。ひたいのしわが漢字の「王」に見える、といわれます。",
"ボストン・テリア": "アメリカのボストン生まれ。きちんとした黒と白の毛並みから、「アメリカン・ジェントルマン」とよばれています。",
"イタリアン・グレーハウンド": "むかしから貴族に愛され、イタリアで人気になったことからこの名前に。グレーハウンドの仲間では小柄な犬種といわれます。",
"シェットランド・シープドッグ": "スコットランドのシェトランド諸島生まれの牧羊犬。コリーによく似た、かしこくて小さな牧羊犬です。",
"ゴールデン・レトリバー": "19世紀のスコットランドで、水鳥を拾ってくる猟犬として作り出されました。やさしい性格で、盲導犬やセラピー犬としても活躍しています。",
"ラブラドール・レトリバー": "もともとはニューファンドランド島の漁師の相棒。イギリスで猟犬として磨かれ、今の姿になりました。泳ぎがとても得意です。",
"ボーダー・コリー": "イギリスの「境界」の地方で羊を追っていた犬。犬の中でもとくにかしこい犬種といわれます。",
"ミニチュア・オーストラリアン・シェパード": "名前にオーストラリアとありますが、育てられたのはアメリカ。牛や羊を追う元気いっぱいの牧場犬です。",
"シベリアン・ハスキー": "シベリアで、チュクチの人たちがそりを引かせていた犬です。目の色が左右でちがう子もいます。",
"サモエド": "シベリアのサモエード族とくらしていた犬。口の両端が上がっていつも笑っているように見えるので、「サモエド・スマイル」とよばれます。",
"秋田犬": "秋田県生まれの日本犬で、天然記念物。渋谷駅で飼い主を待ちつづけた「忠犬ハチ公」も秋田犬でした。",
"スタンダード・プードル": "プードルの中でいちばん大きいサイズで、プードルの原型といわれます。もとは水鳥を拾ってくる猟犬でした。",
"バーニーズ・マウンテン・ドッグ": "名前はスイスのベルン州から。農場で荷車を引いたり、家畜の番をしたりする働き者でした。",
"ダルメシアン": "名前はダルマチア地方から。ルーツははっきりしていません。生まれたときは真っ白で、黒いぶちは生後数週間ごろから出てきます。",
"アメリカン・コッカー・スパニエル": "名前の「コッカー」は、ヤマシギ（ウッドコック）の猟をしたことから。イギリスのスパニエルがアメリカで別の犬種になりました。",
"ブルドッグ": "イギリスを代表する犬。名前にはむかしの見世物の歴史がありますが、いまはおだやかな性格で愛されています。",
"ホワイト・スイス・シェパード": "白いシェパードの血を引く犬種。アメリカの犬が祖先で、スイスで犬種として認められました。",
"ニューファンドランド": "カナダのニューファンドランド島生まれの大型犬。足に水かきがあり、泳ぎが得意で、水難救助犬としても活躍してきました。"
};
const CARDS=_O.map((d,i)=>({no:String(i+1).padStart(3,'0'),id:'c'+d[0],n:d[1],r:d[2],breed:d[3],color:d[4],desc:d[5],tv:BREED_TV[d[3]]||'',img:'cards/c'+d[0]+'.webp',th:'cards/t'+d[0]+'.webp'}));
// 出る確率：カードがあるレア度だけで割り直す（まだ無いレア度は出ない）
const effRates=()=>{ const av=['N','R','SR'].filter(k=>CARDS.some(c=>c.r===k)); const t=av.reduce((a,k)=>a+RATES[k],0)||1; const o={N:0,R:0,SR:0}; av.forEach(k=>o[k]=RATES[k]/t*100); return o; };

// ---- データ ----
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const yest=()=>{const d=new Date();d.setDate(d.getDate()-1);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
const loadX=()=>{ let x={}; try{ x=JSON.parse(localStorage.getItem(XK)||'{}')||{}; }catch(e){}
  x.v=1; x.cards=x.cards||{}; x.badges=x.badges||{}; x.title=x.title||''; x.st=x.st||{}; x.st.plays=x.st.plays||0; x.st.wins=x.st.wins||0; x.st.clears=x.st.clears||0; x.st.games=x.st.games||[];
  x.jk=Array.isArray(x.jk)?x.jk:[]; x.login=x.login||{last:'',streak:0,max:0}; x.first=x.first||{}; return x; };
const saveX=x=>{ try{ localStorage.setItem(XK,JSON.stringify(x)); }catch(e){} };
const syncCoins=()=>{ try{ const Q=JSON.parse(localStorage.getItem('mcgc_p')||'{}'); if(typeof Q.coins==='number') H.P.coins=Q.coins; }catch(e){} };
const life=()=>H.P.coins+(H.P.spent||0);

// ---- バッジ ----
const owned=x=>CARDS.filter(c=>x.cards[c.id]>0).length;
const BADGES=[
  {id:'first',  n:'はじめの一歩',   d:'ゲームを1回あそぶ',        v:x=>x.st.plays,           g:1,   rw:10},
  {id:'play10', n:'あそびはじめ',   d:'ゲームを10回あそぶ',       v:x=>x.st.plays,           g:10,  rw:20},
  {id:'play100',n:'ゲームマニア',   d:'ゲームを100回あそぶ',      v:x=>x.st.plays,           g:100, rw:100},
  {id:'win10',  n:'しょうぶし',     d:'CPUに10回勝つ',            v:x=>x.st.wins,            g:10,  rw:30},
  {id:'win50',  n:'しょうぶの達人', d:'CPUに50回勝つ',            v:x=>x.st.wins,            g:50,  rw:100},
  {id:'clr10',  n:'パズルすき',     d:'パズルを10回クリア',       v:x=>x.st.clears,          g:10,  rw:30},
  {id:'clr50',  n:'パズル名人',     d:'パズルを50回クリア',       v:x=>x.st.clears,          g:50,  rw:100},
  {id:'kind5',  n:'いろいろあそび', d:'5種類のゲームであそぶ',    v:x=>x.st.games.length,    g:5,   rw:30},
  {id:'kind15', n:'たんけんか',     d:'15種類のゲームであそぶ',   v:x=>x.st.games.length,    g:15,  rw:80},
  {id:'st3',    n:'3日つづけて',    d:'3日れんぞくでログイン',    v:x=>x.login.max,          g:3,   rw:20},
  {id:'st7',    n:'1しゅうかん',    d:'7日れんぞくでログイン',    v:x=>x.login.max,          g:7,   rw:50},
  {id:'st30',   n:'ゲームセンターの主', d:'30日れんぞくでログイン',v:x=>x.login.max,         g:30,  rw:150},
  {id:'zoo9',   n:'図鑑はんぶん',   d:'図鑑を半分あつめる',        v:x=>owned(x),             g:Math.ceil(CARDS.length/2),   rw:50},
  {id:'zoo18',  n:'ワンコ博士',     d:'図鑑をコンプリート',   v:x=>owned(x),             g:CARDS.length,  rw:200},
  {id:'sr1',    n:'キラキラ発見',   d:'スーパーレアを引く',       v:x=>CARDS.filter(c=>c.r==='SR'&&x.cards[c.id]>0).length, g:1, rw:30},
  {id:'coin1k', n:'コインためびと', d:'コインを合計1,000ためる',  v:()=>life(),              g:1000,rw:50},
  {id:'coin5k', n:'コイン大富豪',   d:'コインを合計5,000ためる',  v:()=>life(),              g:5000,rw:150},
  {id:'coin500',n:'コインコレクター',d:'コインを合計500ためる',    v:()=>life(),              g:500, rw:30},
  {id:'play300',n:'ゲーム大すき',   d:'ゲームを300回あそぶ',      v:x=>x.st.plays,           g:300, rw:150},
  {id:'play500',n:'ゲームの王さま', d:'ゲームを500回あそぶ',      v:x=>x.st.plays,           g:500, rw:250},
  {id:'win100', n:'むてきの勝負師', d:'CPUに100回勝つ',           v:x=>x.st.wins,            g:100, rw:200},
  {id:'clr100', n:'パズルマスター', d:'パズルを100回クリア',      v:x=>x.st.clears,          g:100, rw:200},
  {id:'st14',   n:'2しゅうかん',    d:'14日れんぞくでログイン',   v:x=>x.login.max,          g:14,  rw:80},
  {id:'st60',   n:'ふたつきの友',   d:'60日れんぞくでログイン',   v:x=>x.login.max,          g:60,  rw:250},
  {id:'st100',  n:'ゲームセンターの伝説', d:'100日れんぞくでログイン',v:x=>x.login.max,       g:100, rw:400},
  {id:'zoo75',  n:'図鑑ほぼ完成',   d:'図鑑を4分の3あつめる',     v:x=>owned(x),             g:Math.ceil(CARDS.length*3/4), rw:100},
  {id:'cm12',   n:'コロン＆ムーン大すき', d:'コロン＆ムーンのカードを全部あつめる', v:x=>CARDS.filter(c=>c.breed==='コロン＆ムーン'&&x.cards[c.id]>0).length, g:CARDS.filter(c=>c.breed==='コロン＆ムーン').length, rw:100},
  {id:'sr3',    n:'キラキラコレクター', d:'スーパーレアを3枚あつめる', v:x=>CARDS.filter(c=>c.r==='SR'&&x.cards[c.id]>0).length, g:3, rw:80},
  {id:'srall',  n:'キラキラマスター', d:'スーパーレアを全部あつめる', v:x=>CARDS.filter(c=>c.r==='SR'&&x.cards[c.id]>0).length, g:CARDS.filter(c=>c.r==='SR').length, rw:200},
  {id:'coin10k',n:'コイン王',       d:'コインを合計10,000ためる', v:()=>life(),              g:10000,rw:300}
];
// 表示順：かんたん→むずかしい（IDは変えない。順番だけ並べ替える）
{ const ORDER=['first','coin500','play10','st3','kind5','sr1','win10','clr10','coin1k','st7','zoo9','sr3','st14','kind15','win50','clr50','play100','coin5k','zoo75','play300','st30','cm12','win100','clr100','srall','play500','st60','coin10k','zoo18','st100'];
  BADGES.sort((a,b)=>{ const i=ORDER.indexOf(a.id), j=ORDER.indexOf(b.id); return (i<0?99:i)-(j<0?99:j); }); }
function checkBadges(){ const x=loadX(), got=[];
  BADGES.forEach(b=>{ if(!x.badges[b.id] && b.v(x)>=b.g){ x.badges[b.id]=today(); got.push(b); } });
  if(got.length){ saveX(x); got.forEach((b,i)=>{ setTimeout(()=>{ H.addCoins(b.rw); H.toast('🏅 バッジ「'+b.n+'」 +'+b.rw); try{H.SFX.coin()}catch(e){} },400+i*1400); }); }
  return got; }

// ---- 連続ログイン（index.html のログインボーナスから呼ぶ。追加コインを返す）----
const LOGIN_EXTRA={3:10,7:30,14:50,30:100};
function onLogin(){ const x=loadX(), t=today(); if(x.login.last===t) return 0;
  x.login.streak = x.login.last===yest() ? x.login.streak+1 : 1; x.login.last=t; x.login.max=Math.max(x.login.max,x.login.streak);
  saveX(x); setTimeout(checkBadges,1500); return LOGIN_EXTRA[x.login.streak]||0; }
const streak=()=>{ const x=loadX(); return (x.login.last===today()||x.login.last===yest())?x.login.streak:0; };

// ---- ガチャ ----
function roll(guaranteeR){ const e=effRates(); let r=Math.random()*100, rar=r<e.SR?'SR':r<e.SR+e.R?'R':'N';
  if(!CARDS.some(c=>c.r===rar)) rar=CARDS.some(c=>c.r==='R')?'R':'SR';
  if(guaranteeR&&rar==='N') rar=CARDS.some(c=>c.r==='R')?'R':'SR';
  const pool=CARDS.filter(c=>c.r===rar); return pool[Math.floor(Math.random()*pool.length)]; }
function pull(n){ const key=n===10?'gacha10':'gacha1', price=PRODUCTS[key].price; syncCoins();
  if(H.P.coins<price) return {err:`コインが足りないよ（あと ${price-H.P.coins}）`};
  H.P.coins-=price; H.P.spent=(H.P.spent||0)+price;
  const x=loadX(), res=[]; let refund=0, hasR=false;
  for(let i=0;i<n;i++){ const last=(i===n-1&&n===10&&!hasR); const c=roll(last); if(c.r!=='N') hasR=true;
    const isNew=!(x.cards[c.id]>0); if(isNew){ x.nw=x.nw||{}; x.nw[c.id]=Date.now(); } x.cards[c.id]=(x.cards[c.id]||0)+1; if(!isNew) refund+=REFUND[c.r]; res.push({c,isNew}); }
  if(refund){ H.P.coins+=refund; H.P.spent-=refund; }
  saveX(x); H.save(); H.drawPlayer(); setTimeout(checkBadges,800);
  return {res,refund,price}; }

// ---- 画面 ----
const css=`
#exBtn{margin:10px 0 2px;display:flex;flex-direction:column;align-items:center;justify-content:center;position:relative;width:100%;border:0;box-shadow:none;background:url(img/ex/en_natural.webp) center/100% 100% no-repeat;aspect-ratio:1080/338;padding:0 6% 0 24%;font-weight:900;font-size:clamp(15px,5vw,20px);line-height:1.2;color:#6b4220;text-shadow:0 1px 0 #fff8;-webkit-tap-highlight-color:transparent}
#exBtn:active{transform:scale(.98)}#exBtn small{font-size:.58em!important;opacity:.85}
body[data-theme=retro] #exBtn{background-image:url(img/ex/en_retro.webp);aspect-ratio:1080/346;color:#ffe9b8;text-shadow:0 1px 2px #000a}
body[data-theme=neon] #exBtn{background-image:url(img/ex/en_neon.webp);aspect-ratio:1080/358;color:#fff;text-shadow:0 0 6px #ff4fd8,0 0 12px #ff4fd8}
#exBtn i{position:absolute;top:-6px;right:8px;background:#e74c3c;color:#fff;border-radius:10px;font:900 11px sans-serif;padding:2px 7px;font-style:normal;display:none}
#exBtn.new i{display:block}
#exBtn i{width:36px;height:36px;background:url(img/ex/nw.webp) center/contain no-repeat;font-size:0;color:transparent;padding:0;border-radius:0}
#mEx .card.ex{background:linear-gradient(rgba(18,10,58,.3),rgba(18,10,58,.5)),#1a1060 url(img/ex/bg.webp) center top/cover no-repeat;color:#fff;border:2px solid #a98aff;--ink:#fff;--sub:#d8ccff}
#mEx .card.ex{display:flex;flex-direction:column;overflow:hidden;height:min(90vh,780px);padding-bottom:10px}#mEx .card.ex>.exBn,#mEx .card.ex>.cn,#mEx .card.ex>.tbs,#mEx .card.ex>.acts{flex:none}#mEx .card.ex>#exBody{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:2px 2px 6px}#mEx .card.ex>.acts{margin-top:8px}#mEx .card.ex>.acts .btn{padding-top:10px;padding-bottom:10px}.ex .exBk{position:sticky;top:0;z-index:3;display:block;width:auto;margin:0 0 6px;padding:7px 16px!important;font-size:13px}.ex .exBn{background:url(img/ex/banner.webp) center/100% 100% no-repeat;aspect-ratio:4.2/1;margin:0 -6px 2px;display:flex;align-items:center;justify-content:center}
.ex .exBn span{font-weight:900;font-size:17px;color:#7a3b00;text-shadow:0 1px 0 #fff3c4;letter-spacing:.04em;margin-top:2%}
.ex .pack{width:42%;max-width:170px;display:block;margin:10px auto;filter:drop-shadow(0 6px 10px rgba(0,0,0,.5));animation:exFloat 3s ease-in-out infinite}
.ex .note,.ex .rates{color:var(--sub)}.ex .cinfo{background:rgba(255,255,255,.14)}
@keyframes exFloat{0%,100%{transform:translateY(0) rotate(-1.5deg)}50%{transform:translateY(-8px) rotate(1.5deg)}}
.ex .cn{text-align:center;font-weight:900;font-size:14px;margin:2px 0 8px;display:flex;align-items:center;justify-content:center;gap:4px}.ex .cn .ic{margin:0 2px 0 8px}.ex .cn .ic:first-child{margin-left:0}
.ex .cw{display:inline-flex;align-items:center;gap:2px;white-space:nowrap;vertical-align:middle}.ex .ic{height:1.3em;width:auto;vertical-align:middle;flex:none}
.ex .tbs button .ic{height:26px;display:block;margin:0 auto 2px}
.ex .bd .bi .ic{height:32px;width:auto}
.ex .btn{background:url(img/ex/b_purple.webp) center/100% 100% no-repeat;border:0;box-shadow:none;color:#fff;text-shadow:0 1px 2px #3a0a70;padding:16px 12px;font-weight:900}
.ex .gbtn .btn{background-image:url(img/ex/b_gold.webp);color:#5a2d00;text-shadow:0 1px 0 #fff6}
.ex .btn:disabled{background-image:url(img/ex/b_grey.webp)!important;color:#eee;text-shadow:0 1px 1px #0008;opacity:1}
.ex .gbtn .btn{padding:20px 22px;display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:center;gap:2px 6px;font-size:14px;line-height:1.2}.ex .pr{display:inline-flex;align-items:center;gap:3px;white-space:nowrap}.ex .gbtn .btn small{flex-basis:100%;font-size:10px;text-align:center}.ex .gbtn .btn br{display:none}
.ex .btn:active:not(:disabled){transform:scale(.97)}
.ex .tbs{display:flex;gap:6px;margin-bottom:10px}.ex .tbs button{flex:1;border:none;border-radius:14px;padding:8px 2px;font:inherit;font-weight:900;font-size:12px;background:rgba(20,8,60,.55);color:#d8ccff;line-height:1.25}
.ex .tbs button.on{background:url(img/ex/b_tab.webp) center/100% 100% no-repeat;color:#fff;text-shadow:0 1px 2px #3a0a70;padding:12px 6px}
.ex .gbox{text-align:center;padding:6px 0}
.ex .gbtn{display:flex;gap:8px}.ex .gbtn .btn{flex:1}.ex .btn:disabled{opacity:.45}
.ex .rates{font-size:11.5px;color:var(--sub);line-height:1.7;margin-top:8px;text-align:center}
.ex .res{display:grid;grid-template-columns:repeat(auto-fill,minmax(88px,1fr));gap:8px;margin:10px 0}
.ex .cd{position:relative;border-radius:12px;overflow:hidden;border:3px solid #bbb;background:rgba(127,127,127,.15);aspect-ratio:1;animation:exPop .45s cubic-bezier(.2,1.4,.4,1) both}
.ex .cd img{width:100%;height:100%;object-fit:cover;display:block}
.ex .cd b{position:absolute;left:0;right:0;bottom:0;font-size:10.5px;padding:2px 3px;background:rgba(0,0,0,.55);color:#fff;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ex .cd .nw{position:absolute;top:3px;left:3px;background:#e74c3c;color:#fff;font:900 10px sans-serif;border-radius:8px;padding:1px 6px}
.ex .cd .ct{position:absolute;top:3px;right:3px;background:rgba(0,0,0,.6);color:#fff;font:900 10px sans-serif;border-radius:8px;padding:1px 6px}
.ex .cd.R{border-color:#4da3ff}.ex .cd.SR{border-color:#ffd34d;box-shadow:0 0 12px #ffd34d}
.ex .cd.lock{filter:grayscale(1) brightness(.5);border-color:#888}.ex .cd.lock::after{content:"？";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 30px sans-serif;color:#fff}
.ex .zoo{grid-template-columns:repeat(3,1fr)}
.ex .bd{display:flex;gap:10px;align-items:center;padding:8px 6px;border-bottom:1px solid rgba(127,127,127,.25)}
.ex .bd .bi{font-size:26px;width:34px;text-align:center}.ex .bd.lk .bi{opacity:.5;filter:grayscale(1)}.ex .bd .pg{display:block;height:5px;border-radius:3px;background:rgba(127,127,127,.3);margin:4px 0 1px;overflow:hidden}.ex .bd .pg i{display:block;height:100%;background:var(--main,#c9a227)}.ex .bd .pn{font-size:10.5px}.ex .bd .rwd{flex:none;min-width:58px;text-align:right;font-weight:900;font-size:13px;white-space:nowrap}.ex .bd .rwd .cw{justify-content:flex-end}.ex .bd .rwd em{font-style:normal;font-size:11px;color:var(--sub)}.ex .bd.got .rwd em{color:#6c6}
.ex .bd .bt{flex:1}.ex .bd .bt b{display:block;font-size:14px}.ex .bd .bt small{display:block;font-size:11.5px;color:var(--sub)}
.ex .bd button{border:none;border-radius:12px;padding:6px 10px;font:inherit;font-weight:900;font-size:12px;background:rgba(127,127,127,.25);color:var(--ink)}
.ex .bd button.on{background:var(--main);color:#fff}
.ex .big{text-align:center}.ex .big img{width:100%;max-width:340px;border-radius:16px;border:3px solid #bbb}
.ex .big.SR img{border-color:#ffd34d;box-shadow:0 0 16px #ffd34d}.ex .big.R img{border-color:#4da3ff}

.tcw{container-type:inline-size;perspective:900px}
.ex .cards .tcw,.ex .bigc .tcw{position:relative}
.ex .cards .tcw::before,.ex .bigc .tcw::before{content:"";position:absolute;inset:-28%;z-index:-1;background:url(img/ex/halo_n.webp) center/contain no-repeat;pointer-events:none;transition:opacity .6s;opacity:.9}
.ex .tcw:has(.tc.R)::before{background-image:url(img/ex/halo_r.webp)!important}.ex .tcw:has(.tc.SR)::before{background-image:url(img/ex/halo_sr.webp)!important}
.ex .cards .tcw:has(.tc.down)::before{opacity:0}
.exOpn{position:fixed;inset:0;z-index:99;background:rgba(10,5,40,.88);display:flex;align-items:center;justify-content:center;flex-direction:column}
.exOpn .hl{position:absolute;width:min(95vw,520px);aspect-ratio:1;background:center/contain no-repeat;opacity:0;transition:opacity .35s}.exOpn .hl.on{opacity:1}
.exOpn img.pk{position:relative;width:min(46vw,210px);filter:drop-shadow(0 8px 14px #0008)}
.exOpn img.pk.sh{animation:exShake .4s linear infinite}
@keyframes exShake{0%,100%{transform:rotate(0)}25%{transform:rotate(-3deg) translateX(-3px)}75%{transform:rotate(3deg) translateX(3px)}}
.exOpn.out{opacity:0;transition:opacity .25s}
.tc{position:relative;width:100%;aspect-ratio:5/7;font-size:11px;cursor:pointer;--rx:0deg;--ry:0deg;--mx:50%;--my:50%}
.tc .in{position:absolute;inset:0;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.3,1.3,.5,1)}
.tc.down .in{transform:rotateY(180deg)}
.tc.tilt .in{transition:transform .08s linear;transform:rotateX(var(--rx)) rotateY(var(--ry))}
.tc .f,.tc .bk{position:absolute;inset:0;border-radius:4.5% / 3.2%;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.tcw{filter:drop-shadow(0 2px 3px rgba(0,0,0,.35))}.tcw:has(.tc.SR){filter:drop-shadow(0 0 7px rgba(255,211,77,.85)) drop-shadow(0 2px 3px rgba(0,0,0,.35))}.tcw:has(.tc.R){filter:drop-shadow(0 0 6px rgba(90,170,255,.7)) drop-shadow(0 2px 3px rgba(0,0,0,.35))}
.tc .f{display:flex;flex-direction:column;padding:var(--pt) var(--pr) var(--pb) var(--pl);--pt:7.9cqw;--pr:6.4cqw;--pb:8.4cqw;--pl:6.5cqw;background:#f6ecd6;--bc:#4a3a2a}
.tc .f::after{content:"";position:absolute;inset:0;background:url(img/ex/fN.webp) center/100% 100% no-repeat;pointer-events:none;z-index:2}
.tc.R .f{--pt:10.6cqw;--pr:8cqw;--pb:11.4cqw;--pl:8.1cqw;background:#e4edf9;--bc:#1d3a6a}.tc.R .f::after{background-image:url(img/ex/fR.webp)}
.tc.SR .f{--pt:10.8cqw;--pr:7.3cqw;--pb:13.6cqw;--pl:7.2cqw;background:#fbf0cc;--bc:#6b4a00}.tc.SR .f::after{background-image:url(img/ex/fSR.webp)}
.tc .art{position:relative;width:100%;flex:1;min-height:0;border-radius:2%;overflow:hidden;background:#222}
.tc img{-webkit-user-drag:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;pointer-events:none}
.tc .art img{width:100%;height:100%;object-fit:cover;display:block}
.tc .bar{flex:none;height:auto;overflow:visible;margin:0;background:none;border-radius:0;display:flex;justify-content:space-between;align-items:center;font-weight:900;color:var(--bc);padding:1.5cqw 9.5cqw 4.2cqw 10.5cqw;line-height:1.15}
.tc .nm{min-width:0;font-size:11px;font-size:5.8cqw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tc .rr{font-size:5.6cqw;letter-spacing:-1px;color:#a07000;flex:none;margin-left:2px}
.tc.R .rr{color:#1d5fc0}.tc.N .rr{color:#8a8a8a}
@font-face{font-family:'CinzelNo';font-weight:700;src:url(data:font/woff2;base64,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) format('woff2')}
.tc .no{position:absolute;left:calc(var(--pl) + 2cqw);bottom:calc(var(--pb) + 14.5cqw);font:700 4.8cqw 'CinzelNo',Georgia,serif;letter-spacing:.08em;color:#ffe9a8;text-shadow:0 1px 1px rgba(0,0,0,.6);background:rgba(20,10,50,.55);border-radius:6cqw;padding:.3cqw 2.4cqw;z-index:3}
.tc .sh{position:absolute;inset:0;z-index:3;pointer-events:none;border-radius:inherit;opacity:0;mix-blend-mode:color-dodge;background:linear-gradient(115deg,transparent 15%,rgba(255,255,255,.7) 38%,rgba(255,170,255,.55) 48%,rgba(140,255,255,.55) 58%,transparent 80%);background-size:260% 260%;background-position:var(--mx) var(--my)}
.tc .art .sh{display:none}.tc.R .sh{opacity:.15}.tc.SR .sh{opacity:.3;animation:exSweep 3.2s ease-in-out infinite}.tc.tilt.SR .sh,.tc.tilt.R .sh{opacity:.5}
.tc.tilt .sh{animation:none;opacity:.8!important}
.tc .bk{background:url(img/ex/back.webp) center/100% 100% no-repeat;transform:rotateY(180deg);font-size:0;color:transparent}
.tc.burst::after{content:"";position:absolute;inset:-45%;background:url(img/ex/burst.webp) center/contain no-repeat;animation:exBurst .9s ease-out forwards;pointer-events:none;z-index:5}
.tc.SR .art::after{content:"✨";position:absolute;top:6%;left:8%;font-size:9cqw;animation:exTw 1.6s infinite}
.tc.lock .f{background:url(img/ex/lock.webp) center/100% 100% no-repeat}.tc.lock .f>*,.tc.lock .f::after{display:none!important}.tc.lock .f::before{content:"？";position:absolute;left:0;right:0;top:34%;text-align:center;font:900 30cqw/1 sans-serif;color:#ffe08a;text-shadow:0 0 3cqw #ffb800,0 0 8cqw #c78a00;opacity:.9}
.tc .ct{position:absolute;top:6%;right:8%;background:rgba(0,0,0,.65);color:#fff;font:900 6.5cqw sans-serif;border-radius:10px;padding:0 5px;z-index:3}
.tc .art img.nwt.wait{display:none}.tc .art img.nwt{position:absolute;top:1%;left:2%;width:48%;height:auto;object-fit:contain;inset:auto;right:auto;bottom:auto;top:1%;left:2%;z-index:3;transform-origin:left top;filter:drop-shadow(0 1px 2px rgba(0,0,0,.45));animation:nwp 1.2s ease-in-out infinite;pointer-events:none}@keyframes nwp{50%{transform:scale(1.12)}}.tc .nw{position:absolute;top:3%;left:4%;width:17cqw;height:17cqw;background:url(img/ex/nw.webp) center/contain no-repeat;font-size:0;color:transparent;padding:0;z-index:3;filter:drop-shadow(0 1px 2px #0006)}
.ex .cards{display:grid;gap:8px;margin:10px 0}.ex .cards.c1{grid-template-columns:minmax(0,72%);justify-content:center}.ex .cards.c5{grid-template-columns:repeat(5,1fr)}.ex .cards.c3{grid-template-columns:repeat(3,1fr)}
.ex .cards.c5 .nm,.ex .cards.c5 .no{display:none}.ex .cards.c5 .bar{justify-content:center;padding:.5cqw 0 1.5cqw}.ex .cards.c5 .rr{font-size:13cqw;margin:0;letter-spacing:-.02em;line-height:1}
.ex .cinfo .tv{margin-top:8px;padding-top:8px;border-top:1px dashed rgba(255,255,255,.3)}.ex .jkI{display:block;height:26px;margin:0 auto}
.ex #exBody{position:relative}
.ex .jkFr{position:relative;container-type:inline-size;aspect-ratio:1000/324;background:url(img/ex/jk_frame.webp) center/100% 100% no-repeat}
.ex .jkTt{position:absolute;left:12%;right:12%;top:45%;bottom:15%;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:6cqw;color:#5a3300;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 0 rgba(255,255,255,.6)}
.ex .jkDeck{position:relative;display:flex;align-items:center;justify-content:center;gap:8px;margin:6px 0 4px;max-width:100%}
.ex .exLoad{position:absolute;inset:0;z-index:20;display:none;align-items:center;justify-content:center;border-radius:22px;background:#1a1060;color:#fff}.ex .exLoad.on{display:flex}.ex .exLd{text-align:center;font-weight:900;font-size:14px}.ex .exLd i{display:block;width:44px;height:44px;margin:0 auto 10px;border:5px solid rgba(255,255,255,.25);border-top-color:#ffd96a;border-radius:50%;animation:exSpin .8s linear infinite}@keyframes exSpin{to{transform:rotate(360deg)}}.ex .jkTop .note{margin:0 0 4px}.ex .jkMore{display:block;width:100%;margin-top:4px;padding:11px 8px;border:1.5px dashed rgba(255,226,140,.6);border-radius:14px;background:rgba(20,8,60,.5);color:#ffe9a8;font:900 13px inherit;white-space:nowrap}.ex .jkList{padding-bottom:50px}#mEx .card.ex{position:relative}.ex .jkMini{position:absolute;left:12px;right:12px;z-index:6;display:flex;align-items:center;gap:6px;padding:5px 8px 5px 12px;border-radius:22px;border:2px solid #ffd96a;background:linear-gradient(#3a1f9a,#24106e);box-shadow:0 4px 14px #0009}.ex .jkMini[hidden]{display:none}.ex .jkMini .mt{flex:1;min-width:0;font-weight:900;font-size:13px;color:#fff4c8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ex .jkMini button{flex:none;border:0;background:none;padding:0;width:34px;height:34px;-webkit-tap-highlight-color:transparent}.ex .jkMini button img{width:100%;height:100%;display:block;pointer-events:none}.ex .jkMini button:active{transform:scale(.92)}.ex .jkDisc{width:68px;height:68px;flex:none;background:url(img/ex/jk_disc.webp) center/contain no-repeat;filter:drop-shadow(0 3px 5px rgba(0,0,0,.5))}.ex .jkDeck.pl .jkDisc{animation:jkSpin 5s linear infinite}
@keyframes jkSpin{to{transform:rotate(360deg)}}
.ex .jkCt{display:flex;align-items:center;gap:4px}.ex .jkCt button{border:0;background:none;padding:0;width:38px;height:38px;-webkit-tap-highlight-color:transparent;outline:none}.ex .jkCt button.big{width:50px;height:50px}.ex .jkCt button img{width:100%;height:100%;display:block;pointer-events:none}.ex .jkCt button:active{transform:scale(.92)}
.ex .jkNt{position:absolute;bottom:20%;width:22px;height:22px;background:url(img/ex/jk_notes.webp) 0 0/400% 200% no-repeat;opacity:0;pointer-events:none}.ex .jkDeck.pl .jkNt{animation:jkFloat 3.2s ease-in infinite}
@keyframes jkFloat{0%{opacity:0;transform:translate(0,0) rotate(-8deg) scale(.7)}15%{opacity:1}100%{opacity:0;transform:translate(var(--dx,10px),-58px) rotate(12deg) scale(1.1)}}
.ex .jkList{display:flex;flex-direction:column;gap:4px;margin-top:6px}
.ex .jkRow{position:relative;aspect-ratio:900/166;display:flex;align-items:center;font-size:13px;font-weight:700;color:#ffe9a8;padding:0 2.4%}
.ex .jkRow::before{content:'';position:absolute;inset:0;background:url(img/ex/jk_row.webp) center/100% 100% no-repeat;z-index:0}
.ex .jkRow>*{position:relative;z-index:1}
.ex .jkRow b{flex:none;width:12.6%;text-align:center;font:700 13px 'CinzelNo',Georgia,serif;color:#fff4c8}.ex .jkRow span{flex:1;padding:0 8px 0 10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ex .jkRow i{flex:none;width:12.6%;text-align:center;font-style:normal;color:#ffe08a}
.ex .jkRow.now::before{filter:brightness(1.35) saturate(1.3) drop-shadow(0 0 5px #ffd34d)}.ex .jkRow.now span{color:#fff}
.ex .jkRow.lk::before{filter:grayscale(1) brightness(.75)}.ex .jkRow.lk span{letter-spacing:.2em;color:#cfcfd8}.ex .jkRow.lk b{color:#d8d8e0}
.ex .jkRow button{flex:none;border:0;border-radius:10px;padding:3px 8px;margin-right:8px;background:url(img/ex/b_gold.webp) center/100% 100% no-repeat;color:#5a2d00;font-weight:900;font-size:10px;white-space:nowrap}.ex .jkRow button:disabled{background-image:url(img/ex/b_grey.webp);color:#eee}
.ex .jkPop{position:fixed;left:50%;top:45%;width:62%;transform:translate(-50%,-50%);pointer-events:none;z-index:9;animation:jkPop 2.2s ease-out forwards;text-align:center}.ex .jkPop img{width:100%;display:block;filter:drop-shadow(0 6px 14px rgba(0,0,0,.6))}.ex .jkPop b{position:absolute;left:0;right:0;bottom:4%;color:#fff;font-size:13px;text-shadow:0 1px 3px #000}
@keyframes jkPop{0%{opacity:0;transform:translate(-50%,-50%) scale(.5)}15%{opacity:1;transform:translate(-50%,-50%) scale(1.05)}25%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-56%) scale(1)}}
.ex .zsw{display:flex;align-items:center;gap:10px;margin:2px 0 8px;font-weight:900;font-size:13px;cursor:pointer}.ex .zsw input{display:none}
.ex .zsw i{width:46px;height:26px;border-radius:13px;background:rgba(255,255,255,.25);position:relative;flex:none;transition:background .2s}.ex .zsw i::after{content:"";position:absolute;left:3px;top:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s;box-shadow:0 1px 3px #0006}
.ex .zsw input:checked+i{background:#9b59ff}.ex .zsw input:checked+i::after{transform:translateX(20px)}
.ex .hold{display:flex;align-items:center;justify-content:center;gap:4px}.ex .hold .bigc{margin:6px 0;flex:none;transition:transform .2s}.ex .hold:has(.tc.tilt) .bigc{transform:scale(1.06)}.ex .hold:has(.tc.tilt) .tcw{filter:drop-shadow(0 10px 14px rgba(0,0,0,.55))}
.ex .arw{position:relative;z-index:3;border:1.5px solid #e8c25a;background:rgba(30,12,80,.75);color:#ffe08a;border-radius:50%;width:34px;height:34px;font-size:14px;flex:none}.ex .arw:disabled{opacity:.25}
.ex .exnav{display:flex;align-items:center;justify-content:center;gap:16px;font-weight:900;font-size:13px;margin-bottom:4px}.ex .exnav button{border:0;border-radius:50%;width:38px;height:38px;background:rgba(255,255,255,.2);color:#fff;font-size:16px}.ex .exnav button:disabled{opacity:.3}
.ex .big{touch-action:pan-y}
.ex .bigc{width:72%;margin:6px auto}.ex .cinfo{font-size:13px;line-height:1.75;word-break:normal;line-break:strict;text-align:left;background:rgba(0,0,0,.05);border-radius:10px;padding:8px 12px;margin:6px 0 10px}
@keyframes exSweep{0%,100%{background-position:0% 30%}50%{background-position:100% 70%}}
@keyframes exBurst{0%{transform:scale(.2);opacity:1}100%{transform:scale(1.6);opacity:0}}
@keyframes exTw{0%,100%{opacity:.2;transform:scale(.7)}50%{opacity:1;transform:scale(1.2)}}
@keyframes exPop{0%{transform:scale(.3) rotate(-8deg);opacity:0}100%{transform:none;opacity:1}}`;
const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);


const _pre=['bg','banner','i_gacha','i_zoo','i_badge','i_coin','i_medal','i_flame','jk_tab','fN','fR','fSR','back','lock','pk1','pk2','pk3','halo_n','halo_r','halo_sr','burst','pack','nw','b_gold','b_grey','b_purple','b_tab'];let _pd=false;
let _pp=null;
const preload=()=>{ if(_pp) return _pp; _pd=true; _pp=Promise.race([Promise.all(_pre.map(n=>new Promise(r=>{ const i=new Image(); i.onload=i.onerror=r; i.src='img/ex/'+n+'.webp'; })).concat([new Promise(r=>{ const i=new Image(); i.onload=i.onerror=r; i.src='img/coin_paw.webp'; })])),new Promise(r=>setTimeout(r,4000))]); return _pp; };
const player=document.getElementById('player');
player.insertAdjacentHTML('afterend','<button class="btn exBtn" id="exBtn">ワンコ図鑑ガチャ<small style="font-weight:700;opacity:.85">（カード集め・バッジ・ジュークボックス）</small><i>NEW</i></button>');
document.body.insertAdjacentHTML('beforeend','<div class="modal" id="mEx"><div class="card ex"><div class="exLoad" id="exLoad"><div class="exLd"><i></i><span>読み込み中…</span></div></div><div class="exBn"><span>ワンコ図鑑ガチャ</span></div><div class="cn" id="exCoin"></div><div class="tbs" id="exTabs"></div><div id="exBody"></div><div class="jkMini" id="jkMini" hidden></div><div class="acts"><button class="btn" data-close="mEx">とじる</button></div></div></div>');
// カード名が長くて切れるときは、文字を縮めて収める（最小は6割。それでも入らなければ…で省略）
const fitNames=()=>{ document.querySelectorAll('#exBody .tc .nm').forEach(n=>{ if(!n.clientWidth) return; n.style.fontSize=''; if(n.scrollWidth<=n.clientWidth) return;
  const f=parseFloat(getComputedStyle(n).fontSize), k=Math.max(.6,n.clientWidth/n.scrollWidth*.97); n.style.fontSize=(f*k)+'px'; }); };
let _fr=0; const _sched=()=>{ cancelAnimationFrame(_fr); _fr=requestAnimationFrame(fitNames); };
new MutationObserver(_sched).observe(document.getElementById('mEx'),{childList:true,subtree:true}); addEventListener('resize',_sched);
const $=id=>document.getElementById(id);
$('mEx').addEventListener('click',e=>{ if(e.target.id==='mEx') $('mEx').classList.remove('show'); });
$('mEx').querySelector('[data-close]').onclick=()=>$('mEx').classList.remove('show');
let tab='gacha', last=null, detail=null, msg='', jkOpen=false;
const STARS={N:'★',R:'★★',SR:'★★★'};
const isNewC=(x,id)=>{ const t=x.nw&&x.nw[id]; return !!t&&(Date.now()-t)<3*864e5; };
const tcard=(c,o)=>{ o=o||{}; return `<div class="tcw"><div class="tc ${c.r}${o.down?' down':''}${o.lock?' lock':''}" data-id="${c.id}"><div class="in"><div class="f"><div class="art"><img src="${o.big?c.img:c.th}" alt="${c.n}" decoding="async"${o.big||o.down?'':' loading="lazy"'}>${o.nw?`<img class="nwt${o.down?' wait':''}" src="img/new_mark.webp" alt="NEW">`:''}${o.ct?`<span class="ct">×${o.ct}</span>`:''}<div class="sh"></div></div><div class="bar"><span class="nm">${c.n}</span><span class="rr">${STARS[c.r]}</span></div><span class="no">No.${c.no}</span><div class="sh"></div></div><div class="bk">🐾</div></div></div></div>`; };
function reveal(root,burstSR){ const cs=[...root.querySelectorAll('.tc.down')]; cs.forEach((el,i)=>setTimeout(()=>{ el.classList.remove('down'); setTimeout(()=>el.querySelectorAll('.nwt.wait').forEach(n=>n.classList.remove('wait')),420); if(el.classList.contains('SR')){ el.classList.add('burst'); try{H.SFX.fan()}catch(e){} } else { try{H.SFX.tap()}catch(e){} } },500+i*(cs.length>1?260:0))); cs.forEach(el=>el.onclick=()=>{ el.classList.remove('down'); setTimeout(()=>el.querySelectorAll('.nwt.wait').forEach(n=>n.classList.remove('wait')),420); }); }
function tiltOn(el){ const tc=el.querySelector('.tc'); const mv=e=>{ const r=tc.getBoundingClientRect(), x=(e.clientX-r.left)/r.width, y=(e.clientY-r.top)/r.height; tc.classList.add('tilt'); tc.style.setProperty('--ry',((x-.5)*26)+'deg'); tc.style.setProperty('--rx',((.5-y)*26)+'deg'); tc.style.setProperty('--mx',(x*100)+'%'); tc.style.setProperty('--my',(y*100)+'%'); };
  const out=()=>{ tc.classList.remove('tilt'); tc.style.setProperty('--rx','0deg'); tc.style.setProperty('--ry','0deg'); };
  tc.addEventListener('pointermove',mv); tc.addEventListener('pointerdown',e=>{ try{tc.setPointerCapture(e.pointerId)}catch(_){} mv(e); }); tc.addEventListener('pointerup',out); tc.addEventListener('pointerleave',out); tc.addEventListener('pointercancel',out); tc.style.touchAction='none'; }
function draw(){
  syncCoins(); const x=loadX(), n=owned(x), bn=BADGES.filter(b=>x.badges[b.id]).length;
  $('exCoin').innerHTML=`<img class="ic" src="img/ex/i_coin.webp" alt="" style="height:1.5em"> ${H.P.coins.toLocaleString()} コイン`+(streak()>1?`<img class="ic" src="img/ex/i_flame.webp" alt="" style="height:1.4em"> ${streak()}日れんぞく`:'');
  $('exTabs').innerHTML=[['gacha','<img class="ic" src="img/ex/i_gacha.webp" alt="" style="height:26px">ガチャ'],['zoo',`<img class="ic" src="img/ex/i_zoo.webp" alt="" style="height:26px">図鑑 ${n}/${CARDS.length}`],['badge',`<img class="ic" src="img/ex/i_badge.webp" alt="" style="height:26px">バッジ ${bn}/${BADGES.length}`],['juke','<img class="jkI" src="img/ex/jk_tab.webp" alt="">ジューク']].map(t=>`<button data-t="${t[0]}" class="${tab===t[0]?'on':''}">${t[1]}</button>`).join('');
  $('exTabs').querySelectorAll('button').forEach(b=>b.onclick=()=>{ tab=b.dataset.t; detail=null; try{H.SFX.tap()}catch(e){} draw(); });
  if($('jkMini')) $('jkMini').hidden=true; if(window._jkIO){ try{_jkIO.disconnect()}catch(e){} }
  const B=$('exBody'); { const k=tab+'|'+(detail||''); if(B._k!==k){ B._k=k; B.scrollTop=0; } }
  if(detail){ if(x.nw&&x.nw[detail]){ delete x.nw[detail]; saveX(x); } const c=CARDS.find(k=>k.id===detail), own=CARDS.filter(k=>x.cards[k.id]>0), ix=own.findIndex(k=>k.id===detail); B.innerHTML=`<div class="big"><button class="btn exBk" id="exBack2">◀ 図鑑にもどる</button><div class="exnav"><span>${ix+1} / ${own.length}</span></div><div class="hold"><button class="arw" id="exPv" ${own.length<2?'disabled':''}>◀</button><div class="bigc">${tcard(c,{big:true})}</div><button class="arw" id="exNx" ${own.length<2?'disabled':''}>▶</button></div><div class="note">カードを指でもって、かたむけてみてね。◀▶ で次のカード</div><div style="font-weight:900;margin:8px 0 4px">${c.n}　<small>${RNAME[c.r]}・${x.cards[c.id]||0}枚もってる</small></div><div class="cinfo"><div><b>犬種</b>　${c.breed}${c.color?'／'+c.color:''}</div><div>${c.desc}</div>${c.tv?`<div class="tv"><b>🐾 ちょっと豆知識</b><br>${c.tv}</div>`:''}</div><button class="btn" id="exBack">もどる</button></div>`; $('exBack').onclick=()=>{detail=null;draw()}; $('exBack2').onclick=()=>{detail=null;draw()}; tiltOn(B.querySelector('.bigc'));
    [1,-1].forEach(d=>{ if(own.length>1){ const i=new Image(); i.src=own[(ix+d+own.length)%own.length].img; } });
    const go=d=>{ if(own.length<2) return; detail=own[(ix+d+own.length)%own.length].id; try{H.SFX.tap()}catch(e){} draw(); };
    $('exPv').onclick=()=>go(-1); $('exNx').onclick=()=>go(1);
    return; }
  if(tab==='gacha'){
    const p1=PRODUCTS.gacha1.price, p10=PRODUCTS.gacha10.price;
    B.innerHTML=`<div class="gbox"><div class="note">コインで、ワンコの思い出カードを引こう！（全${TOTAL}種）</div>${msg?`<div style="font-weight:900;color:#e74c3c;margin:8px 0">${msg}</div>`:''}
      ${last?`<div class="note center" style="margin:0 0 4px">カードをタップすると図鑑で見られるよ</div><div class="cards ${last.res.length===1?'c1':'c5'}" id="exRes">${last.res.map(r=>tcard(r.c,{down:last.fresh,nw:r.isNew})).join('')}</div>${last.refund?`<div class="note">ダブりは <span class="cw"><img class="ic" src="img/coin_paw.webp" alt="" style="height:1.1em;vertical-align:middle">${last.refund}</span> にもどったよ</div>`:''}`:'<img class="pack" src="img/ex/pack.webp" alt="">'}
      <div class="gbtn"><button class="btn" id="g1" ${H.P.coins<p1?'disabled':''}>1回　<span class="pr"><img class="ic" src="img/ex/i_coin.webp" alt="" style="height:1.2em">${p1}</span></button><button class="btn" id="g10" ${H.P.coins<p10?'disabled':''}>10回　<span class="pr"><img class="ic" src="img/ex/i_coin.webp" alt="" style="height:1.2em">${p10}</span><br><small>レア以上1枚かくてい</small></button></div>
      <div class="rates">出る確率：${['N','R','SR'].filter(k=>effRates()[k]>0).map(k=>RNAME[k]+' '+Math.round(effRates()[k])+'%').join('・')}<br>ダブりは、ノーマル<span class="cw"><img class="ic" src="img/coin_paw.webp" alt="" style="height:1.1em;vertical-align:middle">${REFUND.N}</span>／レア<span class="cw"><img class="ic" src="img/coin_paw.webp" alt="" style="height:1.1em;vertical-align:middle">${REFUND.R}</span>／SR<span class="cw"><img class="ic" src="img/coin_paw.webp" alt="" style="height:1.1em;vertical-align:middle">${REFUND.SR}</span> がもどるよ<br>※コインは遊んでためるだけ。お金では買えません</div></div>`;
    const go=n=>{ const r=pull(n); if(r.err){ msg=r.err; draw(); return; } msg=''; last=r; last.fresh=true; try{H.SFX.coin()}catch(e){}
      const top=r.res.some(q=>q.c.r==='SR')?'sr':r.res.some(q=>q.c.r==='R')?'r':'n'; let done=false;
      const o=document.createElement('div'); o.className='exOpn'; o.innerHTML='<div class="hl"></div><img class="pk sh" src="img/ex/pk1.webp" alt="">'; document.body.appendChild(o);
      const im=o.querySelector('img'), hl=o.querySelector('.hl'); hl.style.backgroundImage='url(img/ex/halo_'+top+'.webp)';
      const fin=()=>{ if(done) return; done=true; o.classList.add('out'); setTimeout(()=>{ o.remove(); draw(); },250); };
      setTimeout(()=>{ im.src='img/ex/pk2.webp'; try{H.SFX.tap()}catch(e){} },700);
      setTimeout(()=>{ im.src='img/ex/pk3.webp'; im.classList.remove('sh'); hl.classList.add('on'); try{H.SFX.fan()}catch(e){} },1250);
      setTimeout(fin,2000); o.onclick=fin; };
    $('g1').onclick=()=>go(1); $('g10').onclick=()=>go(10);
    if(last&&last.fresh){ last.fresh=false; reveal($('exRes')); }
    B.querySelectorAll('#exRes .tc').forEach(e=>{ e.addEventListener('pointerdown',()=>{ e._wd=e.classList.contains('down'); }); e.addEventListener('click',()=>{ if(e._wd||e.classList.contains('down')) return; tab='zoo'; detail=e.dataset.id; draw(); }); });
  } else if(tab==='zoo'){
    const zf=!!x.zf, list=zf?CARDS.filter(c=>x.cards[c.id]>0):CARDS;
    B.innerHTML=`<label class="zsw"><input type="checkbox" id="exZf" ${zf?'checked':''}><i></i><span>持っているカードだけ見る</span></label><div class="note center">タップで大きく見られるよ${zf?'　（◀▶で次のカードへ）':''}</div>${list.length?`<div class="cards c3">${list.map(c=>x.cards[c.id]>0?tcard(c,{ct:x.cards[c.id],nw:isNewC(x,c.id),nwt:1}):tcard(c,{lock:true})).join('')}</div>`:'<div class="note center" style="margin:30px 0">まだカードがないよ。ガチャで引いてみよう！</div>'}`;
    $('exZf').onchange=e=>{ const y=loadX(); y.zf=e.target.checked; saveX(y); draw(); };
    B.querySelectorAll('.tc:not(.lock)').forEach(e=>e.onclick=()=>{ detail=e.dataset.id; draw(); });
  } else if(tab==='juke'){
    const M=window.MCBGM, FREE=[0,1,2], un=i=>FREE.includes(i)||x.jk.includes(i), tt=M?M.titles:[], pr=PRODUCTS.jukeSong.price, ORD=(M&&M.order)||tt.map((_,i)=>i);
    if(!M){ B.innerHTML='<div class="note center">音楽プレイヤーを読み込み中…</div>'; return; }
    const cur=M.cur(), pl=M.playing(), nu=tt.filter((_,i)=>un(i)).length;
    const IM=n=>`<img src="img/ex/${n}.webp" alt="">`;
    B.innerHTML=`<div class="jkTop"><div class="jkFr"><div class="jkTt">${tt[cur]||''}</div></div>
      <div class="jkDeck ${pl?'pl':''}"><i class="jkNt" style="left:12%;background-position:0 0;--dx:-14px;animation-delay:0s"></i><i class="jkNt" style="left:22%;background-position:33.3% 100%;--dx:10px;animation-delay:1.1s"></i><i class="jkNt" style="right:22%;background-position:66.6% 0;--dx:-8px;animation-delay:.6s"></i><i class="jkNt" style="right:12%;background-position:100% 100%;--dx:14px;animation-delay:1.8s"></i>
        <div class="jkDisc"></div><div class="jkCt"><button id="jkPv" aria-label="前の曲">${IM('jk_prev')}</button><button id="jkPp" class="big" aria-label="再生・一時停止">${IM(pl?'jk_pause':'jk_play')}</button><button id="jkNx" aria-label="次の曲">${IM('jk_next')}</button><button id="jkRp" aria-label="くりかえし">${IM(M.rep()?'jk_rep1':'jk_rep0')}</button></div></div>
      <div class="note center">${nu} / ${tt.length} きょく解放ずみ${msg?'　'+msg:''}</div></div>
      <div class="jkList">${(()=>{ const nl=ORD.filter(i=>!un(i)).length, rows=ORD.map((i,p)=>{const t=tt[i];return un(i)?`<div class="jkRow ${i===cur&&pl?'now':''}" data-p="${i}"><b>${String(p+1).padStart(2,'0')}</b><span>${t}</span><i>${i===cur&&pl?'♪':'▶'}</i></div>`:(jkOpen?`<div class="jkRow lk"><b>${String(p+1).padStart(2,'0')}</b><span>？？？</span><button data-u="${i}" ${H.P.coins<pr?'disabled':''}><img class="ic" src="img/ex/i_coin.webp" alt="" style="height:1.1em"> ${pr}</button><i>🔒</i></div>`:'')}); return rows.join('')+(nl?`<button class="jkMore" id="jkMore">🔒 まだ解放されてない曲 あと${nl}曲　${jkOpen?'▲ たたむ':'▼ ひらく'}</button>`:''); })()}</div>`;
    if($('jkMore')) $('jkMore').onclick=()=>{ jkOpen=!jkOpen; try{H.SFX.tap()}catch(e){} draw(); };
    const ul=ORD.filter(un);
    const step=d=>{ const k=ul.indexOf(cur); M.playTrack(ul[((k<0?0:k)+d+ul.length)%ul.length]); };
    { const mn=$('jkMini'), card=mn.parentNode; mn.innerHTML=`<span class="mt">♪ ${tt[cur]||''}</span><button id="mnPv" aria-label="前の曲">${IM('jk_prev')}</button><button id="mnPp" aria-label="再生・一時停止">${IM(pl?'jk_pause':'jk_play')}</button><button id="mnNx" aria-label="次の曲">${IM('jk_next')}</button>`;
      $('mnPv').onclick=()=>step(-1); $('mnNx').onclick=()=>step(1); $('mnPp').onclick=()=>M.toggle();
      const place=()=>{ const ac=card.querySelector('.acts'); mn.style.bottom=(card.clientHeight-ac.offsetTop+4)+'px'; };
      const top=B.querySelector('.jkTop');
      if(window.IntersectionObserver&&top){ window._jkIO=new IntersectionObserver(en=>{ const out=!en[0].isIntersecting; if(out) place(); mn.hidden=!out; },{root:B,threshold:0}); _jkIO.observe(top); } }
    $('jkPv').onclick=()=>step(-1); $('jkNx').onclick=()=>step(1); $('jkPp').onclick=()=>M.toggle(); $('jkRp').onclick=()=>{ M.setRep(!M.rep()); };
    B.querySelectorAll('[data-p]').forEach(e=>e.onclick=()=>{ try{H.SFX.tap()}catch(_){} M.playTrack(+e.dataset.p); });
    B.querySelectorAll('[data-u]').forEach(e=>e.onclick=()=>{ const i=+e.dataset.u; syncCoins(); if(H.P.coins<pr){ msg='コインが足りないよ'; draw(); return; }
      H.P.coins-=pr; H.P.spent=(H.P.spent||0)+pr; const y=loadX(); if(!y.jk.includes(i)) y.jk.push(i); saveX(y); H.save(); H.drawPlayer(); try{H.SFX.coin()}catch(_){} msg='「'+tt[i]+'」を解放！'; draw(); const pp=document.createElement('div'); pp.className='jkPop'; pp.innerHTML='<img src="img/ex/jk_crest.webp" alt=""><b>解放！</b>'; B.appendChild(pp); setTimeout(()=>pp.remove(),2300); });
  } else {
    B.innerHTML=`<div class="note center">バッジをもらうとコインがもらえるよ。</div>`+BADGES.map(b=>{ const got=!!x.badges[b.id], v=Math.min(b.v(x),b.g);
      return `<div class="bd ${got?'got':'lk'}"><span class="bi"><img class="ic" src="img/ex/i_medal.webp" alt="" style="height:32px"></span><span class="bt"><b>${b.n}</b><small>${b.d}</small>${got?'':`<span class="pg"><i style="width:${Math.round(v/b.g*100)}%"></i></span><small class="pn">${v.toLocaleString()} / ${b.g.toLocaleString()}</small>`}</span><span class="rwd">${got?'<em>ゲットずみ</em>':`<span class="cw"><img class="ic" src="img/coin_paw.webp" alt="" style="height:1.3em">+${b.rw}</span>`}</span></div>`; }).join('');
  }
}
if(window.MCBGM) MCBGM.on(()=>{ if(tab==='juke'&&$('mEx').classList.contains('show')) draw(); });
if($('exBtn'))$('exBtn').onclick=()=>{ try{H.actx()}catch(e){} try{H.SFX.tap()}catch(e){} tab='gacha'; detail=null; msg=''; last=null; const E=$('mEx'), L=$('exLoad'); L.classList.add('on'); draw(); E.classList.add('show'); preload().then(()=>{ L.classList.remove('on'); }); checkBadges(); };

// 称号（プレイヤー名の横に表示）
const titleHtml=()=>''; // 称号の表示はやめた（ランクだけ表示）
// 「NEW」：コインでガチャ1回ぶん以上あるとき
const refreshNew=()=>{ syncCoins(); if(!$('exBtn')) return; $('exBtn').classList.toggle('new',H.P.coins>=PRODUCTS.gacha1.price); };
document.addEventListener('visibilitychange',()=>{ if(!document.hidden){ setTimeout(()=>{ refreshNew(); checkBadges(); },300); } });

window.MCX={onLogin,titleHtml,products:PRODUCTS,badges:BADGES,cards:CARDS,refresh:refreshNew};
H.drawPlayer(); refreshNew(); setTimeout(checkBadges,2500);
})();
