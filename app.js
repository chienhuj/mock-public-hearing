/* ==========================================================================
   ⚙️ 模擬公聽會平台核心邏輯 (app.js)
   功能：UI 畫面切換、教師控制台 LocalStorage 讀寫、Gemini API 串接、引導狀態機
   ========================================================================== */

// 預設 5 大台灣真實環境議題資料
const DEFAULT_ISSUES = [
  {
    id: "issue-1",
    type: "都會開發",
    title: "老樹公園改建商場案",
    desc: "市中心的百年老樹公園，是否要砍樹改建成「地下停車場與大型商場」？\n\n【真實案例連結】類似台中火力發電廠與都更綠地爭議。我們希望生活與交通更方便（用電、停車），但也希望擁有健康的空氣和老樹綠地。當兩者衝突時，該怎麼選擇？",
    roles: [
      {
        id: "gov",
        name: "政府機關 (交通局)",
        avatar: "🏢",
        intro: "你是政府機關代表。你的任務是推動都市建設、解決市區停車位不足的問題，並提振地方經濟，所以你通常支持此開發案。",
        refData: "本局評估：該區假日塞車嚴重，引進商場能帶來稅收，地下停車場可提供500個車位。承諾開發會進行環境監測，並在屋頂綠化。",
        hints: {
          q1: "你可以強調：商場與停車場能解決什麼生活問題？帶來什麼好處？",
          q2: "如果環保團體抗議「砍老樹會讓空氣變差、失去綠地」，你可以怎麼用都市繁榮或補償措施回應？",
          q3: "為了讓反對者接受，你是否願意退讓（例如：少蓋一層商場、保留部分最老的大樹）？"
        }
      },
      {
        id: "res",
        name: "在地居民",
        avatar: "🏠",
        intro: "你是在地居民代表。居民意見可能分裂，但你更在乎社區安寧、孩子的遊戲空間以及停車便利性。此處假設你擔心失去綠地。",
        refData: "社區居民發言：我們每天晚上都在這裡散步，老樹有我們三代的記憶。如果改建，工程噪音會維持兩年，以後塞車與廢氣會更嚴重。",
        hints: {
          q1: "想一想：老樹公園對你的家庭和鄰里有什麼不可取代的價值？",
          q2: "如果開發業者說「會給你金錢補償，且以後逛街更方便」，你會怎麼拒絕或回應？",
          q3: "你願意做出什麼妥協？（例如：同意蓋地下停車場，但地面上必須「完全保留老樹與公園」，不蓋商場）"
        }
      },
      {
        id: "dev",
        name: "開發業者",
        avatar: "👷",
        intro: "你是開發商代表。你的任務是帶動地方就業與商機，並為投資人賺取合理利潤，因此你強力支持這個開發案。",
        refData: "業者提案：預計投資10億元，創造500個工作機會。會使用最新綠建築技術，將對老樹的傷害降到最低，並引進特色商家。",
        hints: {
          q1: "想想看：蓋大商場能給地方帶來什麼工作機會與商機？",
          q2: "面對居民擔心「噪音、塞車和環境被破壞」，你會承諾用什麼技術或回饋方案來說服他們？",
          q3: "為了能順利動工，你願意在利潤或設計上做什麼讓步？（例如：減少一半的商場範圍、或是出資把老樹移植到新公園）"
        }
      },
      {
        id: "ngo",
        name: "環保團體",
        avatar: "🌳",
        intro: "你是環保團體代表。你的使命是保護大自然、保留都市的綠肺，並維護老樹的生存權，因此你強烈反對這個開發案。",
        refData: "環團聲明：這些老樹是都市的「綠肺」，能吸收二氧化碳、降低氣溫。砍掉它們改蓋水泥商場是退步的作法，且樹木移植存活率極低。",
        hints: {
          q1: "你可以提出：這座老樹公園在自然生態（吸收碳排放、降溫、鳥類棲地）上有什麼重要性？",
          q2: "如果政府和業者向你保證「移植老樹到其他地方補種」，你會如何質疑他們的說法？",
          q3: "你有什麼折衷的替代方案？（例如：不蓋停車場，改用綠能巴士接駁；或是尋找其他閒置的荒地蓋商場，不碰公園）"
        }
      }
    ]
  },
  {
    id: "issue-2",
    type: "河川保育",
    title: "泥土河岸的水泥高堤防案",
    desc: "為了防範颱風淹水，是否要把天然的泥土河岸全部鋪上「高聳的水泥堤防」？\n\n【真實案例連結】類似南投烏溪雙冬堤防改善工程與集水區解編爭議。蓋水泥堤防能給人類安全（防水災），但會讓河裡的魚蝦螃蟹失去泥土與草地的家。我們該怎麼辦？",
    roles: [
      {
        id: "gov",
        name: "政府機關 (水利局)",
        avatar: "🏢",
        intro: "你是水利局官員。你的最高職責是保護人民的生命財產安全，防止颱風來時洪水氾濫淹沒農田與住家，所以你主張興建水泥堤防。",
        refData: "水利局數據：該河段近十年發生過三次大水災，造成數千萬元損失。蓋防洪堤防是最快、最有效的工程手段，能確保百年不淹水。",
        hints: {
          q1: "想一想：萬一發生大淹水，人民的房子和農田會受到什麼嚴重的損失？",
          q2: "如果環團挑戰你「水泥堤防會把自然生態封死，像住進監牢」，你會如何說明安全比景觀更重要？",
          q3: "你願意做出什麼工程上的退讓？（例如：不蓋全水泥，改用半生態的「疊石工法」，或是保留一段生態緩衝區）"
        }
      },
      {
        id: "res",
        name: "在地居民 (農民)",
        avatar: "🌾",
        intro: "你是在河川附近耕作的農民。你既害怕淹水讓辛苦種的菜泡湯，又擔心水泥堤防阻斷了你取用河水灌溉的通道。",
        refData: "農民心聲：淹水一次，我們一年就白幹了。但如果蓋了三公尺高的水泥牆，我們就看不到河，也無法引水灌溉了，河邊的青蛙也都不見了。",
        hints: {
          q1: "身為農民，水災對你的生計有什麼致命影響？",
          q2: "如果環團說「不要蓋水泥堤防，把地讓給河水淹」，你要如何表達你對財產安全的渴望與兩難？",
          q3: "你覺得什麼方案對你最好？（例如：支持蓋防洪工程，但必須留有階梯方便灌溉，且儘量多用自然石塊而非水泥牆）"
        }
      },
      {
        id: "dev",
        name: "工程營造業者",
        avatar: "👷",
        intro: "你是工程營造商。你支持政府發包這項防洪工程，這能為你的員工帶來工作，你希望用專業的工程技術來解決水患。",
        refData: "工會發言：工程預計僱用在地工人50名。我們會採用最堅固的鋼筋混凝土，保證三十年不漏水，並在堤防外圍彩繪美化。",
        hints: {
          q1: "想想看：這項大型防洪工程能提供當地人什麼工作機會？專業的工程技術如何保護大家？",
          q2: "若有人指責你們「只想要賺工程錢，不在乎河川死活」，你要如何用安全施工與工程品質來回應？",
          q3: "你們能否主動提出改善設計？（例如：設計親水階梯、鋪設生態防砂壩，讓魚類有魚道可以往上游）"
        }
      },
      {
        id: "ngo",
        name: "生態保育協會",
        avatar: "🐸",
        intro: "你是生態保育學家。你強烈反對把天然河岸全部封上水泥，因為這會阻斷水陸生態的連結，讓魚蝦、兩棲類和水鳥滅絕。",
        refData: "研究報告：水泥化會使河川自我淨化能力喪失，水質惡化。烏溪有珍貴的台灣副細鯽，一旦岸邊水泥化，牠們就無法產卵繁殖。",
        hints: {
          q1: "從生態角度出發，天然的泥土與草地河岸，對河裡的生物有什麼特別重要的作用？",
          q2: "如果政府官員挑戰你「如果不蓋水泥牆，淹水死人你要負責嗎？」，你會怎麼以「自然滯洪、與水共存」的綠色思維回應？",
          q3: "你願意提出什麼替代案？（例如：把部分危險區域蓋防護，但其他地方退縮堤防，改建成森林滯洪公園，讓河水有地方宣洩）"
        }
      }
    ]
  },
  {
    id: "issue-3",
    type: "山林開發",
    title: "國家公園觀光纜車案",
    desc: "為讓老人與小孩也能欣賞高山美景，是否要在國家公園興建「高山觀光纜車」？\n\n【真實案例連結】類似南投名間焚化場興建爭議與龍崎掩埋場案。大家想看美景、處理垃圾或繁榮地方，但在珍貴的自然保留區進行大型工程，會對地質與動物造成不可逆的破壞。我們該妥協嗎？",
    roles: [
      {
        id: "gov",
        name: "國家公園管理處",
        avatar: "🏢",
        intro: "你是國家公園的官員。你需要在「保護生態環境」與「推廣平權觀光（讓所有人都能親近大自然）」之間取得平衡。",
        refData: "官方評估：高山步道陡峭，目前只有年輕體壯者能登頂。纜車能提供無障礙環境，且纜車運量大、能集中管理垃圾，減少地表踩踏。",
        hints: {
          q1: "想一想：高山纜車如何幫助行動不便的老人、輪椅族或小朋友欣賞國家公園的美景？",
          q2: "如果環團挑戰你「纜車塔柱會破壞原始森林、打擾黑熊」，你會怎麼承諾做好環評與限制乘客人數？",
          q3: "你願意退讓什麼？（例如：限制纜車營運時間，且「不興建山頂大型遊客中心與旅館」，維持山頂原始風貌）"
        }
      },
      {
        id: "res",
        name: "在地原住民/居民",
        avatar: "🏹",
        intro: "你是在地居民代表。這座高山可能是你們部族的傳統聖山。你既希望觀光客來能改善部落生計，又害怕聖山神聖性被踐踏、環境被弄髒。",
        refData: "部落大會決議：高山是祖靈居住的地方。開放纜車會讓每天有上千人上山，垃圾和污水會污染水源，但年輕人確實需要留在部落工作的機會。",
        hints: {
          q1: "對你們而言，這座聖山與環境有什麼文化傳承上的意義？",
          q2: "如果業者說「會給部落豐厚的回饋金與工作機會」，你會怎麼表達保護文化與生活的底線？",
          q3: "你可以提出什麼合作折衷方案？（例如：同意蓋纜車，但「營運權與導覽必須由部落主導」，並嚴格限制每天的登山客總量）"
        }
      },
      {
        id: "dev",
        name: "觀光開發集團",
        avatar: "👷",
        intro: "你是觀光業代表。你認為台灣擁有世界級的高山景觀，蓋纜車可以包裝成國際觀光亮點，帶動龐大的住宿與餐飲商機。",
        refData: "商業企劃：預估年遊客量達50萬人次，可帶動周邊部落產值5億元。會引進瑞士最先進的安全纜車系統，施工期不使用重型機具。",
        hints: {
          q1: "想想看：國際觀光的亮點，能為當地的商家、餐飲與住宿業者帶來什麼經濟價值？",
          q2: "面對環團質疑「施工會造成山坡地土石流」，你要如何強調你們會使用最新的安全工程與綠色工法？",
          q3: "為了環保，你願意做出什麼妥協？（例如：減少纜車支柱的數量、不蓋山頂商場，甚至撥出一定比例門票收入做為「生態保育基金」）"
        }
      },
      {
        id: "ngo",
        name: "山林保護聯盟",
        avatar: "🐻",
        intro: "你是環保團體代表。你強烈反對在國家公園內動工蓋纜車，這會造成大片檜木林被砍伐，且地質敏感區蓋纜車有安全疑慮。",
        refData: "調查報告：預定路線會穿過瀕危「台灣黑熊」與「帝雉」的棲地。高山地質破碎，地震或豪雨極易造成塔柱崩塌，非常危險。",
        hints: {
          q1: "你能舉出哪些地質危險性（如土石流），或生態破壞（干擾野生動物、砍伐珍貴老樹）的具體理由？",
          q2: "如果官員說「坐纜車比大家自己爬山製造的垃圾更容易集中處理」，你會怎麼反駁這種說法？",
          q3: "你有什麼折衷點子？（例如：改為輔導部落發展「低碳生態導覽小巴」，或是只在山腳下進行虛擬實境(VR)的高山美景體驗）"
        }
      }
    ]
  },
  {
    id: "issue-4",
    type: "鄉鎮開發",
    title: "農地鋪設太陽能板案",
    desc: "為了增加農村收入與綠能發電，是否允許在優良農田上「鋪設大面積太陽能光電板」？\n\n【真實案例連結】類似苗栗灣寶農民戰役與高鐵興建水雉搶救事件。農民耕作辛苦且收入不穩定，蓋光電板能帶來穩定二十年的租金，但也意味著優良的糧食農地將會消失，且可能影響周邊鳥類（如水雉）生存。該如何拿捏？",
    roles: [
      {
        id: "gov",
        name: "政府機關 (能源局)",
        avatar: "🏢",
        intro: "你是能源局官員。你的目標是配合國家的減碳政策，在限期內提高太陽能等綠色能源的比例，減少燒煤發電以改善空氣品質。",
        refData: "政策目標：國家計劃於2030年綠能達到30%。平地光電效率最高，若能利用部分農地發電，能快速減少對火力發電廠的依賴，減少PM2.5。",
        hints: {
          q1: "綠色能源（不用燒煤發電）對於改善全台灣的空氣品質、對抗地球暖化有什麼關鍵幫助？",
          q2: "如果農業團體抗議「農地都拿去發電，大家以後要吃什麼？」，你會怎麼用減碳重要性與「農電共生」技術來回應？",
          q3: "為了保護糧食安全，你願意做什麼政策退讓？（例如：規定只有「低生產力」或「受污染」的農地能蓋，優良農地絕對不准蓋）"
        }
      },
      {
        id: "res",
        name: "在地老農民",
        avatar: "🌾",
        intro: "你是當地的老農夫。你耕作了一輩子，體力越來越差，兒子也到都市工作不願務農。租地給光電業者發電，能讓你得到穩定的退休生活費。",
        refData: "農夫心聲：種稻一公頃一年賺不到十萬，還要看天吃飯。出租給光電板一年可以收三十萬租金，合約還簽二十年，這是我唯一的養老金啊！",
        hints: {
          q1: "身為辛勤但年邁的老農，光電板租金對你和家人的生活能提供什麼穩定的保障？",
          q2: "如果環團和鄰近農民指責你「為了錢出賣土地，害四周農田的溫度上升、水質受熱影響」，你會怎麼訴說你務農的辛苦與無奈？",
          q3: "你願意做什麼折衷？（例如：不把田全部鋪滿，只鋪四成，其餘面積維持種植，或跟其他農民合作綠色種植）"
        }
      },
      {
        id: "dev",
        name: "綠能光電業者",
        avatar: "👷",
        intro: "你是太陽能光電公司代表。你主張開發綠能可以拯救地球，且給農民穩定的回饋。你支持透過高科技光電設備來活化農村經濟。",
        refData: "投資說明：我們會採用最新的無毒太陽能模組，並承諾合約期滿後會將土地還原。我們也提供工作機會，讓當地青年回鄉協助維護設備。",
        hints: {
          q1: "光電投資能為沒落的農村帶來什麼樣的資金投入與青年就業機會？",
          q2: "面對大家擔心「洗太陽能板的化學藥劑會污染農田和地下水」，你會怎麼以「純水清洗、保證無毒」的檢驗數據來回應？",
          q3: "你願意配合做出什麼設計折衷？（例如：挑高太陽能板，讓下方可以繼續種植木耳、咖啡等耐陰作物，達成「農電共生」）"
        }
      },
      {
        id: "ngo",
        name: "糧食安全與保育聯盟",
        avatar: "🦆",
        intro: "你是環保與農業團體代表。你主張土地是糧食的根本，大面積鋪設光電板會破壞農村景觀、使農地破碎化，並破壞如水雉等候鳥的棲地。",
        refData: "研究指出：大面積反光板會干擾鳥類視線，使牠們誤撞受傷。且農地鋪設光電板後，土壤二十年照不到陽光，微生態將徹底死亡。",
        hints: {
          q1: "優良農田與健康的土壤，對於國家糧食自主（不依賴外國進口）和生態棲地有什麼不能被破壞的理由？",
          q2: "如果老農民對你說「我不出租光電，連生活費都沒有，你來養我嗎？」，你會怎麼以「輔導精緻農業、提高稻穀收購價」回應？",
          q3: "你的折衷方案是什麼？（例如：支持綠能，但光電板應該全部蓋在「屋頂、工廠屋頂、或高速公路旁」，而不是鋪在農地上）"
        }
      }
    ]
  },
  {
    id: "issue-5",
    type: "海洋保育",
    title: "離岸風力發電機案",
    desc: "為了發展綠色發電，是否要在海岸線和海裡蓋滿「離岸風力發電機」？\n\n【真實案例連結】類似台江國家公園養蚵困境、海保法漁民抗議與台中港白海豚棲地爭議。風機施工的巨大噪音會讓瀕臨絕種的「中華白海豚」迷路，也會干擾漁民捕魚。我們該如何平衡綠能與海洋生態？",
    roles: [
      {
        id: "gov",
        name: "政府機關 (經濟部)",
        avatar: "🏢",
        intro: "你是經濟部代表。台灣有全世界最好的風場，發展海上風力發電是減少台灣燃煤發電、實現綠能轉型的關鍵戰略，因此你大力推動此開發。",
        refData: "政府報告：海上風力穩定且強大，離岸風電可望替代一部核電廠的發電量。我們會要求業者在施工時使用防音氣泡幕，降低對海洋的干擾。",
        hints: {
          q1: "台灣四周環海，為什麼發展海上離岸風電是台灣減少燒煤、實現「綠能環保國」的最佳機會？",
          q2: "如果漁民和環團向你抱怨「海豚被打擾、漁民沒活路」，你會怎麼以防噪技術（如氣泡幕）與漁業補償金來回應？",
          q3: "你願意在政策上做什麼折衷？（例如：將風電場的位置「再往外海退縮5公里」，避開白海豚主要活動的沿岸保護區）"
        }
      },
      {
        id: "res",
        name: "在地漁民代表",
        avatar: "⛵",
        intro: "你是世代在沿海捕魚、養蚵的漁民。海上架設巨大風機、海底鋪設電纜，會限制你們捕魚的範圍，且電磁波與噪音可能讓魚群消失。",
        refData: "漁民陳情：風機基座佔據了我們傳統的漁場。施工時打樁的巨響，連魚都被嚇跑了，養蚵的竹架也被限制，這等於是要我們失業！",
        hints: {
          q1: "身為漁民，海洋對你們的生計、捕魚生活有什麼不可動搖的重要性？",
          q2: "如果開發商對你說「我們會發放補償金，而且風機基座以後會變成人工魚礁、魚會變多」，你會怎麼表達對生計不確定性的擔憂？",
          q3: "你願意接受的折衷條件是什麼？（例如：要求業者避開捕魚旺季施工，並在風場範圍內留出安全的通道讓漁船能進出與作業）"
        }
      },
      {
        id: "dev",
        name: "風電開發外商",
        avatar: "👷",
        intro: "你是外國風電開發集團代表。你們帶來了世界領先的風電科技與數百億的投資，並希望能幫台灣實現綠能轉型，賺取合理的綠能收益。",
        refData: "企業承諾：我們遵循國際最高的生態標準。會在打樁時使用最新的吸音防護技術，並願意出資協助當地漁港轉型，發展海上風光觀光業。",
        hints: {
          q1: "引進世界級的風電科技與資金，能為台灣的綠能產業與地方漁港轉型帶來什麼長期利益？",
          q2: "面對環團指責你們「外國商人賺完錢就走，留下爛攤子給海洋」，你會怎麼用在地維護合約20年與環境監測報告來回應？",
          q3: "為了降低生態與生計衝擊，你們願意配合做什麼調整？（例如：減少打樁次數、或與漁會合作，雇用漁船擔任警示船與環境監測船）"
        }
      },
      {
        id: "ngo",
        name: "白海豚保護協會",
        avatar: "🐬",
        intro: "你是鯨豚保護學者。你極力抗議在台灣西部狹窄的白海豚通道上蓋滿風機。打樁的低頻噪音會震碎白海豚的耳膜，導致牠們死亡與滅絕。",
        refData: "科學調查：中華白海豚在台灣只剩不到50隻。牠們靠聽覺回聲定位來覓食和生存。風機打樁高達160分貝，會對海豚造成毀滅性的傷害。",
        hints: {
          q1: "為什麼珍貴的中華白海豚（台灣特有亞種）對於維持台灣海洋生態的多樣性有不可磨滅的地位？",
          q2: "如果官員說「不用風電，就要多燒煤，空氣污染也會害人得癌症」，你會怎麼以「綠能不該犧牲瀕危生態」的觀點回應？",
          q3: "你的折衷方案是什麼？（例如：支持風電，但必須強制業者「只能在非黑潮與海豚繁殖期施工」，並由公正第三方全程監督防噪）"
        }
      }
    ]
  }
];

// 預設後端代理網址（部署好 Cloudflare Worker 後，可將網址貼在這裡，
// 這樣產生的學生網址就會很簡短，例如：https://你的帳號.github.io/hearing/?class=XXXX）
const DEFAULT_BACKEND_URL = 'https://hearing-api-proxy.chienhuj.workers.dev';

// 應用程式狀態變數
let issues = [];
let selectedIssue = null;
let selectedRole = null;
let currentStep = 'intro'; // 'intro', 'q1', 'q2', 'q3', 'end'
let chatHistory = [];
let apiKey = '';

// 學生模式與後端代理狀態
let isStudentMode = false;
let studentClassId = '';
let studentClassName = '';
let activeBackendUrl = '';

// ==========================================================================
// 🚀 初始化與 LocalStorage / 學生模式資料載入
// ==========================================================================
document.addEventListener('DOMContentLoaded', async () => {
  initDOM();

  const params = new URLSearchParams(window.location.search);
  const classIdParam = (params.get('class') || '').trim();
  const apiParam = (params.get('api') || '').trim();

  if (classIdParam) {
    // 🎓 學生模式：鎖定教師設定、從後端載入課程、完全不接觸 API 金鑰
    await enterStudentMode(classIdParam, apiParam);
    return;
  }

  // 👩‍🏫 教師模式
  initData();
  checkApiKeyStatus();
  
  // 嘗試還原先前對話狀態，若無則常規初始化議題列表
  const restored = restoreChatState();
  if (!restored) {
    renderIssues();
  }
});

// 進入學生模式：鎖定介面、向後端取得班級議題（不含金鑰）
async function enterStudentMode(classId, apiParam) {
  isStudentMode = true;
  studentClassId = classId;
  apiKey = ''; // 確保學生模式記憶體中絕無金鑰

  // 鎖定 UI：隱藏「教師設定」按鈕與「請先設定 API 金鑰」警告橫幅（class + inline style 雙重保險）
  if (document.body) document.body.classList.add('student-mode');
  if (dom.btnOpenSettings) {
    dom.btnOpenSettings.classList.add('hidden');
    dom.btnOpenSettings.style.display = 'none';
  }
  if (dom.apiStatusBadge) {
    dom.apiStatusBadge.classList.add('hidden');
    dom.apiStatusBadge.style.display = 'none';
  }
  if (dom.studentClassBadge) {
    dom.studentClassBadge.classList.remove('hidden');
    dom.studentClassBadge.style.display = '';
    dom.studentClassBadge.textContent = '🏫 載入班級中...';
  }

  // 解析後端代理網址（優先順序：網址 ?api= > 程式碼預設 > 本機紀錄）
  activeBackendUrl = normalizeUrl(apiParam || DEFAULT_BACKEND_URL || localStorage.getItem('hearing_backend_url') || '');
  if (!activeBackendUrl) {
    showStudentLoadError('此學生網址缺少後端伺服器設定，請通知老師重新產生學生網址。');
    return;
  }

  if (dom.issueGrid) {
    dom.issueGrid.innerHTML = '<div class="student-loading-banner">⏳ 正在載入老師設定的公聽會課程，請稍候...</div>';
  }

  try {
    const res = await fetch(`${activeBackendUrl}/api/class/${encodeURIComponent(classId)}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `無法載入班級設定（狀態碼 ${res.status}）`);
    }
    if (!Array.isArray(data.issues) || data.issues.length === 0) {
      throw new Error('此班級尚未設定任何公聽會議題。');
    }

    issues = data.issues;
    studentClassName = data.className || `班級 ${classId}`;
    if (dom.studentClassBadge) {
      dom.studentClassBadge.textContent = `🏫 ${studentClassName}`;
    }
    if (dom.issueNumInput) {
      dom.issueNumInput.max = String(issues.length);
    }

    const restored = restoreChatState();
    if (!restored) {
      renderIssues();
    }
  } catch (err) {
    console.error('載入班級設定失敗', err);
    showStudentLoadError(`無法載入班級課程：${err.message}\n請向老師確認網址是否正確，或稍後重新整理試試看。`);
  }
}

function showStudentLoadError(message) {
  if (dom.studentClassBadge) {
    dom.studentClassBadge.textContent = '⚠️ 班級載入失敗';
  }
  if (dom.issueGrid) {
    const safeHtml = String(message).replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>');
    dom.issueGrid.innerHTML = `<div class="student-error-banner"><strong>哎呀，找不到這堂課的設定</strong><br>${safeHtml}</div>`;
  }
}

function normalizeUrl(url) {
  return String(url || '').trim().replace(/\/+$/, '');
}

// 初始化資料 (嘗試從 LocalStorage 載入，若無則使用預設)
function initData() {
  const savedIssues = localStorage.getItem('hearing_issues');
  if (savedIssues) {
    try {
      issues = JSON.parse(savedIssues);
    } catch (e) {
      console.error("載入 LocalStorage 議題失敗，使用預設值", e);
      issues = [...DEFAULT_ISSUES];
    }
  } else {
    issues = [...DEFAULT_ISSUES];
    localStorage.setItem('hearing_issues', JSON.stringify(issues));
  }

  // 載入 API Key
  apiKey = (localStorage.getItem('gemini_api_key') || '').trim();
}

// ==========================================================================
// 🖥️ UI 元素初始化與事件綁定
// ==========================================================================
let dom = {};

function initDOM() {
  dom = {
    // 畫面區
    screenIssue: document.getElementById('screen-issue'),
    screenRole: document.getElementById('screen-role'),
    screenChat: document.getElementById('screen-chat'),
    
    // 列表區
    issueGrid: document.getElementById('issue-grid'),
    roleGrid: document.getElementById('role-grid'),
    
    // 快捷輸入
    issueNumInput: document.getElementById('issue-number-input'),
    btnSubmitIssueNum: document.getElementById('btn-submit-issue-num'),
    
    // 角色選擇返回鈕與預覽區
    btnBackToIssue: document.querySelector('.btn-back-to-issue'),
    selectedIssuePreview: document.getElementById('selected-issue-preview'),
    
    // 聊天室
    chatIssueTitle: document.getElementById('chat-issue-title'),
    chatIssueDesc: document.getElementById('chat-issue-desc'),
    chatRoleBadge: document.getElementById('chat-role-badge'),
    chatRoleDesc: document.getElementById('chat-role-desc'),
    chatMessages: document.getElementById('chat-messages'),
    chatInput: document.getElementById('chat-input'),
    btnSendMessage: document.getElementById('btn-send-message'),
    btnRestartFlow: document.getElementById('btn-restart-flow'),
    btnExitToMain: document.getElementById('btn-exit-to-main'),
    hintText: document.getElementById('hint-text'),
    taskText: document.getElementById('task-text'),
    
    // 進度節點
    nodeIntro: document.getElementById('step-node-intro'),
    nodeQ1: document.getElementById('step-node-q1'),
    nodeQ2: document.getElementById('step-node-q2'),
    nodeQ3: document.getElementById('step-node-q3'),
    nodeEnd: document.getElementById('step-node-end'),
    
    // 彈出視窗與教師控制台
    studentClassBadge: document.getElementById('student-class-badge'),
    apiStatusBadge: document.getElementById('api-status-badge'),
    btnOpenSettings: document.getElementById('btn-open-settings'),
    btnCloseSettings: document.getElementById('btn-close-settings'),
    settingsModal: document.getElementById('settings-modal'),
    btnSaveSettings: document.getElementById('btn-save-settings'),
    btnCancelSettings: document.getElementById('btn-cancel-settings'),
    inputApiKey: document.getElementById('input-api-key'),

    // 班級與學生網址分享
    inputBackendUrl: document.getElementById('input-backend-url'),
    btnTestBackend: document.getElementById('btn-test-backend'),
    backendHealthMsg: document.getElementById('backend-health-msg'),
    inputClassName: document.getElementById('input-class-name'),
    keySourceRadios: document.querySelectorAll('input[name="key-source-mode"]'),
    ownerTokenGroup: document.getElementById('owner-token-group'),
    inputOwnerToken: document.getElementById('input-owner-token'),
    btnPublishClass: document.getElementById('btn-publish-class'),
    btnUpdateClass: document.getElementById('btn-update-class'),
    btnNewClass: document.getElementById('btn-new-class'),
    shareResultBox: document.getElementById('share-result-box'),
    shareClassId: document.getElementById('share-class-id'),
    shareStudentUrl: document.getElementById('share-student-url'),
    btnCopyStudentUrl: document.getElementById('btn-copy-student-url'),
    linkPreviewStudent: document.getElementById('link-preview-student'),
    shareAdminToken: document.getElementById('share-admin-token'),
    btnToggleAdminToken: document.getElementById('btn-toggle-admin-token'),
    btnCopyAdminToken: document.getElementById('btn-copy-admin-token'),
    shareQrImg: document.getElementById('share-qr-img'),
    
    // 教師控制台內部頁籤與編輯器
    tabBtns: document.querySelectorAll('.tab-btn'),
    tabPanes: document.querySelectorAll('.tab-pane'),
    editorIssueList: document.getElementById('editor-issue-list'),
    btnAddIssue: document.getElementById('btn-add-issue'),
    issueEditForm: document.getElementById('issue-edit-form'),
    noIssuePlaceholder: document.getElementById('no-issue-selected-placeholder'),
    editIssueId: document.getElementById('edit-issue-id'),
    editIssueTitle: document.getElementById('edit-issue-title'),
    editIssueType: document.getElementById('edit-issue-type'),
    editIssueDesc: document.getElementById('edit-issue-desc'),
    editorRoleContainer: document.getElementById('editor-role-container'),
    btnAddRole: document.getElementById('btn-add-role'),
    btnSaveIssue: document.getElementById('btn-save-issue'),
    btnDeleteIssue: document.getElementById('btn-delete-issue'),
    
    // 備份還原
    btnExportConfig: document.getElementById('btn-export-config'),
    inputImportFile: document.getElementById('input-import-file'),
    btnResetDefault: document.getElementById('btn-reset-default')
  };

  // 事件綁定：快捷編號輸入
  dom.btnSubmitIssueNum.addEventListener('click', handleIssueNumSubmit);
  dom.issueNumInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') handleIssueNumSubmit();
  });

  // 返回按鈕
  dom.btnBackToIssue.addEventListener('click', () => {
    switchScreen('issue');
  });

  // 教師控制台開關
  dom.btnOpenSettings.addEventListener('click', openSettingsModal);
  dom.btnCloseSettings.addEventListener('click', closeSettingsModal);
  dom.btnCancelSettings.addEventListener('click', closeSettingsModal);
  dom.btnSaveSettings.addEventListener('click', saveGeneralSettings);

  // 點擊 Modal 外部可關閉
  dom.settingsModal.addEventListener('click', (e) => {
    if (e.target === dom.settingsModal) closeSettingsModal();
  });

  // 控制台頁籤切換
  dom.tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      dom.tabBtns.forEach(b => b.classList.remove('active'));
      dom.tabPanes.forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(btn.dataset.tab).classList.add('active');
    });
  });

  // 議題編輯器事件
  dom.btnAddIssue.addEventListener('click', prepareNewIssueForm);
  dom.btnAddRole.addEventListener('click', () => addRoleEditorField());
  dom.btnSaveIssue.addEventListener('click', saveIssueData);
  dom.btnDeleteIssue.addEventListener('click', deleteIssueData);

  // 備份還原事件
  dom.btnExportConfig.addEventListener('click', exportConfiguration);
  dom.inputImportFile.addEventListener('change', importConfiguration);
  dom.btnResetDefault.addEventListener('click', resetToDefaultSettings);

  // 班級與學生網址分享事件
  if (dom.btnTestBackend) {
    dom.btnTestBackend.addEventListener('click', testBackendConnection);
  }
  if (dom.keySourceRadios && dom.keySourceRadios.length) {
    dom.keySourceRadios.forEach(radio => {
      radio.addEventListener('change', updateKeySourceUI);
    });
  }
  if (dom.btnPublishClass) {
    dom.btnPublishClass.addEventListener('click', () => publishOrUpdateClass(false));
  }
  if (dom.btnUpdateClass) {
    dom.btnUpdateClass.addEventListener('click', () => publishOrUpdateClass(true));
  }
  if (dom.btnNewClass) {
    dom.btnNewClass.addEventListener('click', resetPublishedClassUI);
  }
  if (dom.btnCopyStudentUrl) {
    dom.btnCopyStudentUrl.addEventListener('click', () => copyToClipboard(dom.shareStudentUrl.value, dom.btnCopyStudentUrl));
  }
  if (dom.btnCopyAdminToken) {
    dom.btnCopyAdminToken.addEventListener('click', () => copyToClipboard(dom.shareAdminToken.value, dom.btnCopyAdminToken));
  }
  if (dom.btnToggleAdminToken) {
    dom.btnToggleAdminToken.addEventListener('click', () => {
      const isPwd = dom.shareAdminToken.type === 'password';
      dom.shareAdminToken.type = isPwd ? 'text' : 'password';
      dom.btnToggleAdminToken.textContent = isPwd ? '隱藏' : '顯示';
    });
  }

  // 聊天室事件
  dom.btnSendMessage.addEventListener('click', handleUserSendMessage);
  dom.chatInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleUserSendMessage();
    }
  });
  dom.btnRestartFlow.addEventListener('click', () => {
    if (confirm("確定要重新開始此角色嗎？目前的對話紀錄將會消失。")) {
      clearChatState();
      startChatSession(selectedIssue, selectedRole);
    }
  });
  dom.btnExitToMain.addEventListener('click', () => {
    if (confirm("確定要離開目前的公聽會，回到議題首頁嗎？")) {
      clearChatState();
      switchScreen('issue');
    }
  });
}

// 檢查並更新 API Badge 狀態
function checkApiKeyStatus() {
  if (apiKey && apiKey.trim().length > 10) {
    dom.apiStatusBadge.className = "badge badge-success";
    dom.apiStatusBadge.textContent = "🟢 API 金鑰已設定";
    if (dom.inputApiKey) dom.inputApiKey.value = apiKey;
  } else {
    dom.apiStatusBadge.className = "badge badge-warning";
    dom.apiStatusBadge.textContent = "⚠️ 請先設定 API 金鑰";
  }
}

// 畫面切換輔助函式
function switchScreen(screenName) {
  dom.screenIssue.classList.remove('active');
  dom.screenRole.classList.remove('active');
  dom.screenChat.classList.remove('active');

  if (screenName === 'issue') {
    dom.screenIssue.classList.add('active');
    renderIssues();
  } else if (screenName === 'role') {
    dom.screenRole.classList.add('active');
  } else if (screenName === 'chat') {
    dom.screenChat.classList.add('active');
  }
}

// ==========================================================================
// 🎨 渲染畫面的資料
// ==========================================================================

// 步驟 1: 渲染議題卡片
function renderIssues() {
  dom.issueGrid.innerHTML = '';
  if (dom.issueNumInput) {
    dom.issueNumInput.max = String(issues.length);
  }
  const quickLabel = document.querySelector('label[for="issue-number-input"]');
  if (quickLabel) {
    quickLabel.textContent = `或者，在此輸入議題編號 (1-${issues.length})：`;
  }
  issues.forEach((issue, index) => {
    const card = document.createElement('div');
    card.className = 'issue-card';
    card.addEventListener('click', () => selectIssue(issue));

    card.innerHTML = `
      <span class="issue-tag">${issue.type || '環境議題'}</span>
      <h3 class="issue-title">${index + 1}. ${issue.title}</h3>
      <p class="issue-desc">${issue.desc.split('\n')[0]}</p>
      <div class="issue-footer">點選開始 ➔</div>
    `;
    dom.issueGrid.appendChild(card);
  });
}

// 選擇議題後的動作
function selectIssue(issue) {
  selectedIssue = issue;
  dom.selectedIssuePreview.innerHTML = `
    <strong>議題：</strong> ${issue.title} <br>
    <small class="muted-text">${issue.desc.replace(/\n/g, '<br>')}</small>
  `;
  renderRoles(issue);
  switchScreen('role');
}

// 快捷編號輸入處理
function handleIssueNumSubmit() {
  const val = parseInt(dom.issueNumInput.value);
  if (val >= 1 && val <= issues.length) {
    selectIssue(issues[val - 1]);
    dom.issueNumInput.value = '';
  } else {
    alert(`請輸入 1 到 ${issues.length} 之間的數字。`);
  }
}

// 步驟 2: 渲染角色卡片
function renderRoles(issue) {
  dom.roleGrid.innerHTML = '';
  const roles = issue.roles || [];
  
  roles.forEach((role) => {
    const card = document.createElement('div');
    card.className = `role-card ${role.id || 'custom'}`;
    card.addEventListener('click', () => selectRole(role));

    card.innerHTML = `
      <div class="role-avatar">${role.avatar || '👤'}</div>
      <h3 class="role-name">${role.name}</h3>
      <span class="role-badge-pill">${getRoleGroupName(role.id)}</span>
      <p class="role-summary">${role.intro.substring(0, 50)}...</p>
    `;
    dom.roleGrid.appendChild(card);
  });
}

function getRoleGroupName(id) {
  const names = { gov: "政府機關", res: "在地居民", dev: "開發業者", ngo: "環保團體" };
  return names[id] || "自訂專家/角色";
}

// 選擇角色後的動作，進入步驟 3
function selectRole(role) {
  selectedRole = role;
  
  // 教師模式才需要檢查本機 API 金鑰；學生模式直接透過後端代理呼叫
  if (!isStudentMode && (!apiKey || apiKey.trim() === '')) {
    alert("在開始之前，請先點擊右上角的「教師設定 ⚙️」輸入 Gemini API 金鑰喔！");
    openSettingsModal();
    return;
  }

  startChatSession(selectedIssue, selectedRole);
}

// ==========================================================================
// 💬 聊天室邏輯與 AI 串接
// ==========================================================================

function startChatSession(issue, role) {
  chatHistory = [];
  currentStep = 'intro';
  switchScreen('chat');

  // 設定左側面板狀態
  dom.chatIssueTitle.textContent = issue.title;
  dom.chatIssueDesc.textContent = issue.desc.split('\n')[0];
  dom.chatRoleBadge.textContent = role.name;
  dom.chatRoleBadge.className = `role-display-badge ${role.id || 'custom'}`;
  dom.chatRoleDesc.textContent = role.intro;

  // 清空訊息
  dom.chatMessages.innerHTML = '';
  dom.chatInput.value = '';
  dom.chatInput.disabled = true;
  dom.btnSendMessage.disabled = true;

  // 更新進度條
  updateProgressBar('intro');
  
  // 顯示思考提示卡：歡迎階段
  updateHintCard('intro');

  // 啟動第一個 AI 請求 (Intro + Q1)
  triggerBotResponse();
  saveChatState();
}

// 更新引導進度條 UI
function updateProgressBar(step) {
  const steps = ['intro', 'q1', 'q2', 'q3', 'end'];
  const nodes = [dom.nodeIntro, dom.nodeQ1, dom.nodeQ2, dom.nodeQ3, dom.nodeEnd];
  
  const activeIdx = steps.indexOf(step);
  nodes.forEach((node, idx) => {
    node.classList.remove('active', 'done');
    if (idx < activeIdx) {
      node.classList.add('done');
    } else if (idx === activeIdx) {
      node.classList.add('active');
    }
  });
}

// 更新思考提示卡內容
function updateHintCard(step) {
  let task = "";
  let hint = "";
  const hints = selectedRole.hints || {};
  
  if (step === 'intro') {
    task = "請仔細閱讀 AI 引導員為您說明的角色身分與立場。";
    hint = "AI 引導員正在為你準備背景資料，請稍等喔！";
  } else if (step === 'q1') {
    task = "你贊成還是反對這個開發案？請說出一個最重要的理由。";
    hint = hints.q1 || "想一想：這個開發案會對你的角色帶來什麼好處？或者什麼嚴重的損失？這是你表態支持或反對的關鍵原因。";
  } else if (step === 'q2') {
    task = "面對其他人的質疑或反對意見，你會怎麼回應和說明？";
    hint = hints.q2 || "反方提出了強烈的反對意見！試著想想看：你如何保護你的立場，或是你的角色有什麼補償做法、安全科學數據可以證明你的堅持是合理的？";
  } else if (step === 'q3') {
    task = "為了讓大家都能接受，你願意做出什麼「退讓」或「折衷方案」？";
    hint = hints.q3 || "公聽會需要共識。想想看，你有沒有什麼「退一步」的折衷方案？（例如：減少範圍、限時段開放、移地重種、做好配套等）這樣大家才有可能達成共識。";
  } else if (step === 'end') {
    task = "恭喜你！你已經順利完成了這次的模擬公聽會任務。";
    hint = "非常棒！你成功為你的角色發聲了。你可以點擊左側「重新開始公聽會」扮演其他角色，體驗不同的看法喔！";
  }
  
  if (dom.taskText) dom.taskText.textContent = task;
  dom.hintText.textContent = hint;
}

// 新增對話訊息至畫面上
function appendMessage(sender, text) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `message ${sender}`;
  
  const senderName = sender === 'user' ? '👤 你 (扮演 ' + selectedRole.name + ')' : '🎭 AI 引導員';
  msgDiv.innerHTML = `
    <div class="message-sender">${senderName}</div>
    <div class="message-content">${text}</div>
  `;
  
  dom.chatMessages.appendChild(msgDiv);
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

// 顯示/移除 AI 正在打字狀態
function showTypingIndicator() {
  const typingDiv = document.createElement('div');
  typingDiv.className = 'message bot typing-msg-indicator';
  typingDiv.innerHTML = `
    <div class="message-sender">🎭 AI 引導員</div>
    <div class="message-content">
      <div class="typing-indicator">
        <span></span>
        <span></span>
        <span></span>
      </div>
    </div>
  `;
  dom.chatMessages.appendChild(typingDiv);
  dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
}

function removeTypingIndicator() {
  const indicator = dom.chatMessages.querySelector('.typing-msg-indicator');
  if (indicator) indicator.remove();
}

// 處理使用者送出訊息
function handleUserSendMessage() {
  const text = dom.chatInput.value.trim();
  if (!text) return;

  appendMessage('user', text);
  dom.chatInput.value = '';
  dom.chatInput.disabled = true;
  dom.btnSendMessage.disabled = true;

  // 記錄對話歷史
  chatHistory.push({ role: "user", parts: [{ text: text }] });

  // ⚠️ 註：這裡不再手動推進行程，改由 API 判斷學生回答是否過關並回傳 [PASS]/[STAY] 控制。
  saveChatState();
  triggerBotResponse();
}

// ==========================================================================
// 🤖 串接 Google Gemini API
// ==========================================================================

async function triggerBotResponse() {
  showTypingIndicator();

  // 議題與角色背景：放進系統指令，讓 AI 每一輪都記得情境（不只開場那一輪）
  const hasRefData = selectedRole.refData && selectedRole.refData.trim() !== '';
  const contextBlock = `【公聽會議題】：${selectedIssue.title}
【議題詳細故事】：${selectedIssue.desc}
【學生扮演的角色】：${selectedRole.name}（分類：${getRoleGroupName(selectedRole.id)}）
【角色基本指引】：${selectedRole.intro}${hasRefData ? `\n【此角色的真實參考背景資料（說明與提問時請融入）】：\n${selectedRole.refData}` : ''}`;

  // 1. 建立 System Instruction (引導 AI 扮演親切客觀引導員)
  const systemInstruct = `你是一位「國小環境議題公聽會」的 AI 引導員。你的對話對象是國小高年級學生（10-12歲左右）。
請保持語氣親切、友善且客觀，使用的詞彙要符合國小生的理解能力。

${contextBlock}

⚠️ 核心引導與教學原則：
1. **不要盲目稱讚**：只有當學生回答得有道理、具體時，才給予具體、客觀的肯定。學生說「我不知道」、敷衍（如「對啊」、「沒意見」）或亂打字時，絕對不要說「很好」、「太棒了」。
2. **扮演教學引導者**：學生的回答不符合要求時，用友善客觀的口吻給一個具體的思考方向，請他再試一次。
3. **一次只問一個問題**：提問時請把問題「單獨起一行」，並以『❓ 問題：』開頭。絕對不要提前問後面的題目，也不要在還有問題沒回答時說「任務完成」。
4. **標記規則（每次回覆的最末尾都必須加上其中一個，前端程式靠它判斷是否前進）**：
   * 『[PASS]』：學生這一題的回答合格，你已經提出「下一題」或完成「最後總結」。
   * 『[STAY]』：學生這一題的回答不合格，你請他「重新回答同一題」。

整場公聽會共有三題：
* Q1：贊成還是反對這個開發案？說出一個最重要的理由。（合格：明確表態＋至少一個理由）
* Q2：面對反方的質疑，你會怎麼回應？（合格：有試著回應質疑並說明想法）
* Q3：為了讓大家都能接受，你願意做什麼退讓或提出什麼折衷方案？（合格：說出一個具體的退讓或折衷做法）`;

  // 2. 依據「學生目前正在回答哪一題」給予本輪指令
  //    （currentStep 代表學生正在回答的題目；合格 [PASS] 後才會前進）
  let promptText = "";

  if (currentStep === 'intro') {
    promptText = `【本輪任務：開場】
1. 用大約 50-80 字、國小高年級能懂的客觀口吻，說明這個角色在該議題中的「身分」與「常見立場或苦衷」。
2. 說明完後，提出第一題：
❓ 問題：身為這個角色，你「贊成」還是「反對」這個開發案？請說出一個最重要的理由。
3. 只問這一題，不要問後面的題目。（開場不需要加標記）`;
  }
  else if (currentStep === 'q1') {
    promptText = `【本輪任務：判斷學生對 Q1（贊成或反對＋理由）的回答】
* 若合格（明確表態，而且有說出至少一個理由）：先用 1-2 句具體、客觀地回應他的理由，再站在反方立場提出一個具體的質疑作為第二題：
❓ 問題：但是，如果有人對你說「（具體的反方意見）」，你會怎麼回應他呢？
  結尾加上 [PASS]。不要問第三題。
* 若不合格（只表態沒有理由、說不知道、太短、亂打、答非所問）：不要稱讚，給他一個思考方向，然後重新問第一題，結尾加上 [STAY]。`;
  }
  else if (currentStep === 'q2') {
    promptText = `【本輪任務：判斷學生對 Q2（如何回應反方質疑）的回答】
* 若合格（有試著回應質疑並說明想法）：先用 1-2 句具體、客觀地回應，再提出第三題：
❓ 問題：公聽會的目的是找出大家都能接受的辦法。你願意做出什麼「退讓」，或提出什麼「折衷方案」嗎？
  結尾加上 [PASS]。
* 若不合格：不要稱讚，給他一個思考方向，重新問同一個質疑問題，結尾加上 [STAY]。`;
  }
  else if (currentStep === 'q3') {
    promptText = `【本輪任務：判斷學生對 Q3（退讓或折衷方案）的回答】
* 若合格（說出一個具體的退讓或折衷做法）：進行最後總結——具體說出他在三題中表現好的地方（例如勇於表達、能站在不同角度思考），並宣布扮演「${selectedRole.name}」的公聽會任務圓滿完成。不要再提出任何問題。結尾加上 [PASS]。
* 若不合格（完全不退讓、敷衍、說不知道）：不要稱讚，給他一個折衷的思考方向，重新問第三題，結尾加上 [STAY]。`;
  }

  // 本輪指令與學生的回答合併成同一則訊息送出（指令不會顯示在畫面上，也不存入對話紀錄）
  const requestHistory = chatHistory.map(m => ({ role: m.role, parts: m.parts }));
  const last = requestHistory[requestHistory.length - 1];
  if (last && last.role === 'user') {
    requestHistory[requestHistory.length - 1] = {
      role: 'user',
      parts: [{ text: `【學生的回答】：${last.parts[0].text}\n\n${promptText}` }]
    };
  } else {
    requestHistory.push({ role: 'user', parts: [{ text: promptText }] });
  }

  try {
    const data = await callGemini({
      contents: requestHistory,
      systemInstruction: {
        parts: [{ text: systemInstruct }]
      },
      generationConfig: {
        temperature: 0.7,
        // 新一代模型會先「思考」，思考也會佔用輸出額度，所以上限要給寬一點，避免回答被截斷
        maxOutputTokens: 4096
      }
    });

    const parts = (data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts) || [];
    let botReply = parts.filter(p => p.text && !p.thought).map(p => p.text).join('').trim();
    if (!botReply) {
      throw new Error('AI 沒有產生回覆內容，請再試一次。');
    }

    // 解析 PASS 或 STAY 標記
    const hasPass = /\[PASS\]/i.test(botReply);
    const hasStay = /\[STAY\]/i.test(botReply);
    botReply = botReply.replace(/\[(PASS|STAY)\]/gi, '').trim();

    const isPass = decidePass(currentStep, botReply, hasPass, hasStay);

    removeTypingIndicator();
    appendMessage('bot', botReply);

    // 將機器人正式回覆寫入 chatHistory
    chatHistory.push({ role: "model", parts: [{ text: botReply }] });

    // 進度與步驟控制
    if (currentStep === 'intro') {
      currentStep = 'q1';
    } else if (isPass) {
      // 只有在合格時，才推進到下一個步驟
      if (currentStep === 'q1') {
        currentStep = 'q2';
      } else if (currentStep === 'q2') {
        currentStep = 'q3';
      } else if (currentStep === 'q3') {
        currentStep = 'end';
      }
    } else {
      console.log("學生回答未過關，引導員要求留在原步驟重試。");
    }

    // 統一在此處重新整理 UI，保證進度條與提示看板同步
    updateProgressBar(currentStep);
    updateHintCard(currentStep);

    saveChatState();

    // 只要不是 end 階段，就開放學生輸入
    if (currentStep !== 'end') {
      dom.chatInput.disabled = false;
      dom.btnSendMessage.disabled = false;
      dom.chatInput.focus();
    } else {
      clearChatState(); // 成功結束後清除暫存
    }

  } catch (error) {
    console.error("Gemini API 連線錯誤", error);
    removeTypingIndicator();
    appendMessage('bot', `⚠️ 哎呀，連線出了一點問題，請稍後再按一次「發送」。\n(錯誤訊息: ${error.message})`);

    // 把學生剛才的回答放回輸入框，讓他可以直接重送（不必重打）
    const last = chatHistory[chatHistory.length - 1];
    if (last && last.role === 'user') {
      chatHistory.pop();
      dom.chatInput.value = last.parts[0].text;
    }
    if (currentStep === 'intro' && chatHistory.length === 0) {
      if (dom.taskText) dom.taskText.textContent = 'AI 伺服器暫時忙碌中，請點左側「🔄 重新開始此角色」再試一次。';
      if (dom.hintText) dom.hintText.textContent = '這通常是 Google AI 尖峰時段短暫壅塞，等幾秒再點重新開始即可喔！';
      appendMessage('bot', '👉 請按左側「🔄 重新開始此角色」再試一次。');
    } else {
      dom.chatInput.disabled = false;
      dom.btnSendMessage.disabled = false;
    }
    saveChatState();
  }
}

// 判斷這一輪是否「過關」：以 AI 的標記為主，但用回覆內容做雙重檢查，
// 避免 AI 漏標、標錯時，下方任務卡和 AI 實際問的題目對不上。
function decidePass(step, reply, hasPass, hasStay) {
  if (step === 'intro') return false;

  // 找出回覆中 AI 正在問的問題（以「❓」開頭的那一行）
  const qLine = (reply.split('\n').filter(l => l.includes('❓')).pop() || '');
  const asksQ3 = /退讓|折衷|讓步|各退一步|大家都能接受/.test(qLine);
  const asksQ2 = !asksQ3 && /回應|反駁|說服|怎麼回答|如果有人/.test(qLine);

  if (step === 'q3') {
    // 最後一題：只要 AI 還在提問，就絕對不能宣布「任務完成」
    if (qLine) return false;
    return hasPass || !hasStay;
  }
  if (step === 'q1') {
    if (hasPass && !hasStay) return true;
    if (hasStay && !hasPass) return false;
    return asksQ2; // 沒標或標記矛盾：看 AI 是否已經在問第二題
  }
  if (step === 'q2') {
    if (hasPass && !hasStay) return true;
    if (hasStay && !hasPass) return false;
    return asksQ3;
  }
  return false;
}

// ==========================================================================
// ⚙️ 教師控制台邏輯 (Modal, LocalStorage CRUD, Backup)
// ==========================================================================

function openSettingsModal() {
  // 學生模式下完全禁止開啟教師控制台
  if (isStudentMode) return;

  dom.settingsModal.classList.add('active');
  dom.inputApiKey.value = apiKey;
  
  // 渲染左側議題編輯清單與班級分享狀態
  renderEditorIssueList();
  initShareTabUI();
}

function closeSettingsModal() {
  dom.settingsModal.classList.remove('active');
}

// 儲存金鑰與一般設定
function saveGeneralSettings() {
  const keyVal = dom.inputApiKey.value.trim();
  if (keyVal !== apiKey) localStorage.removeItem('gemini_model_cache'); // 換金鑰就重新偵測模型
  apiKey = keyVal;
  localStorage.setItem('gemini_api_key', apiKey);
  checkApiKeyStatus();
  closeSettingsModal();
}

// 渲染控制台左側議題清單
function renderEditorIssueList() {
  dom.editorIssueList.innerHTML = '';
  issues.forEach((issue) => {
    const li = document.createElement('li');
    li.textContent = `[${issue.type || '一般'}] ${issue.title}`;
    li.dataset.id = issue.id;
    li.addEventListener('click', () => selectIssueForEditing(issue));
    dom.editorIssueList.appendChild(li);
  });

  // 重設表單狀態為隱藏
  dom.issueEditForm.classList.add('hidden');
  dom.noIssuePlaceholder.classList.remove('hidden');
}

// 準備編輯選定議題
let currentEditingIssue = null;

function selectIssueForEditing(issue) {
  currentEditingIssue = issue;
  
  // 啟動 Active 樣式
  Array.from(dom.editorIssueList.children).forEach(li => {
    li.classList.toggle('active', li.dataset.id === issue.id);
  });

  dom.noIssuePlaceholder.classList.add('hidden');
  dom.issueEditForm.classList.remove('hidden');

  // 填寫欄位
  dom.editIssueId.value = issue.id;
  dom.editIssueTitle.value = issue.title;
  dom.editIssueType.value = issue.type || '';
  dom.editIssueDesc.value = issue.desc;

  // 填寫角色編輯區
  renderRoleEditorFields(issue.roles || []);
}

// 準備新增議題表單
function prepareNewIssueForm() {
  currentEditingIssue = null;
  Array.from(dom.editorIssueList.children).forEach(li => li.classList.remove('active'));

  dom.noIssuePlaceholder.classList.add('hidden');
  dom.issueEditForm.classList.remove('hidden');

  dom.editIssueId.value = '';
  dom.editIssueTitle.value = '新議題標題';
  dom.editIssueType.value = '環境議題';
  dom.editIssueDesc.value = '請在此輸入核心問題與故事說明...';

  // 給予預設 4 個空白角色
  const defaultRoles = [
    { id: "gov", name: "政府機關", avatar: "🏢", intro: "請填寫該角色在此議題的立場說明...", refData: "", hints: { q1: "", q2: "", q3: "" } },
    { id: "res", name: "在地居民", avatar: "🏠", intro: "請填寫該角色在此議題的立場說明...", refData: "", hints: { q1: "", q2: "", q3: "" } },
    { id: "dev", name: "開發業者", avatar: "👷", intro: "請填寫該角色在此議題的立場說明...", refData: "", hints: { q1: "", q2: "", q3: "" } },
    { id: "ngo", name: "環保團體", avatar: "🌳", intro: "請填寫該角色在此議題的立場說明...", refData: "", hints: { q1: "", q2: "", q3: "" } }
  ];
  renderRoleEditorFields(defaultRoles);
}

// 渲染角色編輯區的表單欄位
function renderRoleEditorFields(roles) {
  dom.editorRoleContainer.innerHTML = '';
  roles.forEach((role, idx) => {
    addRoleEditorField(role, idx);
  });
}

// 新增一個角色編輯卡片
function addRoleEditorField(role = null, index = null) {
  const container = dom.editorRoleContainer;
  const currentCount = container.children.length;
  
  if (currentCount >= 4 && !role) {
    alert("每個議題最多只能設定 4 個角色喔！");
    return;
  }

  const idx = index !== null ? index : currentCount;
  const roleCard = document.createElement('div');
  roleCard.className = 'role-editor-card';
  roleCard.dataset.index = idx;

  const rId = role ? role.id : `custom-${Date.now()}`;
  const rName = role ? role.name : '新角色';
  const rAvatar = role ? role.avatar : '👤';
  const rIntro = role ? role.intro : '';
  const rRefData = role ? (role.refData || '') : '';
  
  const hints = role ? (role.hints || {}) : {};
  const hq1 = hints.q1 || '';
  const hq2 = hints.q2 || '';
  const hq3 = hints.q3 || '';

  roleCard.innerHTML = `
    <button type="button" class="btn-remove-role">&times; 刪除角色</button>
    <div class="role-editor-grid">
      <div class="form-group">
        <label>角色代號 (ID)：</label>
        <input type="text" class="role-id" value="${rId}" readonly>
      </div>
      <div class="form-group">
        <label>角色頭像 (Emoji)：</label>
        <input type="text" class="role-avatar" value="${rAvatar}" placeholder="🏢">
      </div>
      <div class="form-group">
        <label>角色名稱：</label>
        <input type="text" class="role-name" value="${rName}" required>
      </div>
    </div>
    <div class="form-group">
      <label>身分與立場指引 (說明通常是贊成還是反對)：</label>
      <input type="text" class="role-intro" value="${rIntro}" required placeholder="你是...通常為了...所以支持/反對此案。">
    </div>
    <div class="form-group">
      <label>🧩 專家背景參考資料/知識庫 (選填，可貼上該專家發言或新聞報導，2000字內)：</label>
      <textarea class="role-ref-data" rows="3" placeholder="老師若想模擬真實專家，可將該專家的實際新聞發言或報告貼於此。若空白，AI 將自動進行模擬。">${rRefData}</textarea>
    </div>
    <div class="role-hints-section">
      <strong>💡 自訂思考提示卡 (選填，若空白則使用系統預設提示)</strong>
      <div class="role-editor-grid" style="margin-top: 0.5rem;">
        <div class="form-group">
          <label>Q1 提示 (贊成/反對理由)：</label>
          <input type="text" class="role-hint-q1" value="${hq1}" placeholder="想一想...">
        </div>
        <div class="form-group">
          <label>Q2 提示 (面對反方質疑)：</label>
          <input type="text" class="role-hint-q2" value="${hq2}" placeholder="想一想...">
        </div>
        <div class="form-group">
          <label>Q3 提示 (折衷方案想法)：</label>
          <input type="text" class="role-hint-q3" value="${hq3}" placeholder="想一想...">
        </div>
      </div>
    </div>
  `;

  // 綁定移除按鈕
  roleCard.querySelector('.btn-remove-role').addEventListener('click', () => {
    roleCard.remove();
  });

  container.appendChild(roleCard);
}

// 儲存議題編輯
async function saveIssueData() {
  const id = dom.editIssueId.value || `issue-${Date.now()}`;
  const title = dom.editIssueTitle.value.trim();
  const type = dom.editIssueType.value.trim() || '環境議題';
  const desc = dom.editIssueDesc.value.trim();

  if (!title || !desc) {
    alert("請填寫議題標題與故事簡介！");
    return;
  }

  // 抓取角色編輯資料
  const roleCards = dom.editorRoleContainer.querySelectorAll('.role-editor-card');
  const rolesData = [];

  roleCards.forEach(card => {
    const hintsObj = {
      q1: card.querySelector('.role-hint-q1').value.trim(),
      q2: card.querySelector('.role-hint-q2').value.trim(),
      q3: card.querySelector('.role-hint-q3').value.trim()
    };

    rolesData.push({
      id: card.querySelector('.role-id').value,
      avatar: card.querySelector('.role-avatar').value.trim() || '👤',
      name: card.querySelector('.role-name').value.trim(),
      intro: card.querySelector('.role-intro').value.trim(),
      refData: card.querySelector('.role-ref-data').value.trim(),
      hints: hintsObj
    });
  });

  if (rolesData.length === 0) {
    alert("一個議題至少要設定一個角色喔！");
    return;
  }

  const updatedIssue = { id, type, title, desc, roles: rolesData };

  if (currentEditingIssue) {
    // 編輯現有
    const idx = issues.findIndex(i => i.id === id);
    if (idx !== -1) issues[idx] = updatedIssue;
  } else {
    // 新增
    issues.push(updatedIssue);
  }

  // 寫入 LocalStorage
  localStorage.setItem('hearing_issues', JSON.stringify(issues));
  renderEditorIssueList();
  renderIssues();

  const syncMsg = await autoSyncPublishedClassIfNeeded();
  alert(`議題儲存成功！${syncMsg}`);
}

// 刪除議題
async function deleteIssueData() {
  if (!currentEditingIssue) return;
  if (confirm(`確定要刪除「${currentEditingIssue.title}」議題嗎？這將無法復原。`)) {
    issues = issues.filter(i => i.id !== currentEditingIssue.id);
    localStorage.setItem('hearing_issues', JSON.stringify(issues));
    renderEditorIssueList();
    renderIssues();

    const syncMsg = await autoSyncPublishedClassIfNeeded();
    alert(`議題已刪除。${syncMsg}`);
  }
}

// ==========================================================================
// 💾 資料備份、還原與重設
// ==========================================================================

// 匯出 JSON 設定檔（預設不含 API 金鑰，避免教案交流時外洩金鑰）
function exportConfiguration() {
  const config = {
    version: 2,
    exportedAt: new Date().toISOString(),
    issues: issues
  };

  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(config, null, 2));
  const downloadAnchorNode = document.createElement('a');
  downloadAnchorNode.setAttribute("href", dataStr);
  downloadAnchorNode.setAttribute("download", `公聽會平台自訂教材檔_${new Date().toISOString().slice(0,10)}.json`);
  document.body.appendChild(downloadAnchorNode);
  downloadAnchorNode.click();
  downloadAnchorNode.remove();
}

// 匯入 JSON 設定檔（僅匯入議題與角色，自動忽略檔案中任何金鑰欄位）
function importConfiguration(e) {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async function(evt) {
    try {
      const config = JSON.parse(evt.target.result);
      
      if (config.issues && Array.isArray(config.issues)) {
        issues = config.issues;
        localStorage.setItem('hearing_issues', JSON.stringify(issues));

        const hadEmbeddedKey = Boolean(config.apiKey && String(config.apiKey).trim());

        renderEditorIssueList();
        renderIssues();
        const syncMsg = await autoSyncPublishedClassIfNeeded();
        const securityNote = hadEmbeddedKey
          ? "\n\n🛡️ 安全提醒：此檔案內含舊版 API 金鑰欄位，系統已自動忽略以保護金鑰安全。請使用您自己的 Gemini API 金鑰。"
          : "";
        alert(`🎉 匯入教學包成功！已為您更新議題與角色設定。${syncMsg}${securityNote}`);
        closeSettingsModal();
      } else {
        alert("匯入失敗：JSON 格式不正確，找不到有效的議題列表。");
      }
    } catch (err) {
      alert("匯入失敗：無法解析該 JSON 檔案。(" + err.message + ")");
    }
  };
  reader.readAsText(file);
}

// 還原系統預設值
function resetToDefaultSettings() {
  if (confirm("⚠️ 警告：這將會清除您所有的自訂議題與角色背景，並還原成系統預設的「五大台灣真實環境議題」。\n\n確定要還原嗎？")) {
    issues = [...DEFAULT_ISSUES];
    localStorage.setItem('hearing_issues', JSON.stringify(issues));
    apiKey = '';
    localStorage.removeItem('gemini_api_key');
    
    checkApiKeyStatus();
    renderEditorIssueList();
    renderIssues();
    alert("已成功還原為預設設定！");
    closeSettingsModal();
  }
}

// ==========================================================================
// 💾 對話狀態暫存與自動還原 (避免重新整理消耗算力與丟失進度)
// ==========================================================================

function getChatStateKey() {
  return isStudentMode && studentClassId
    ? `hearing_chat_state_${studentClassId}`
    : 'hearing_chat_state';
}

function saveChatState() {
  if (!selectedIssue || !selectedRole) return;
  const state = {
    issueId: selectedIssue.id,
    roleId: selectedRole.id,
    currentStep: currentStep,
    chatHistory: chatHistory
  };
  localStorage.setItem(getChatStateKey(), JSON.stringify(state));
}

function clearChatState() {
  localStorage.removeItem(getChatStateKey());
}

function restoreChatState() {
  const savedState = localStorage.getItem(getChatStateKey());
  if (!savedState) return false;
  
  try {
    const state = JSON.parse(savedState);
    if (!state.issueId || !state.roleId) return false;
    
    // 尋找對應的議題與角色
    const issue = issues.find(i => i.id === state.issueId);
    if (!issue) return false;
    
    const role = issue.roles.find(r => r.id === state.roleId);
    if (!role) return false;
    
    // 還原全域變數
    selectedIssue = issue;
    selectedRole = role;
    currentStep = state.currentStep;
    chatHistory = state.chatHistory || [];
    
    // 初始化 UI
    switchScreen('chat');
    
    // 設定左側面板狀態
    dom.chatIssueTitle.textContent = selectedIssue.title;
    dom.chatIssueDesc.textContent = selectedIssue.desc.split('\n')[0];
    dom.chatRoleBadge.textContent = selectedRole.name;
    dom.chatRoleBadge.className = `role-display-badge ${selectedRole.id || 'custom'}`;
    dom.chatRoleDesc.textContent = selectedRole.intro;
    
    // 清空並重新渲染歷史訊息
    dom.chatMessages.innerHTML = '';
    chatHistory.forEach(msg => {
      const sender = msg.role === 'user' ? 'user' : 'bot';
      const text = msg.parts[0].text;
      appendMessage(sender, text);
    });
    
    // 更新進度與提示卡
    updateProgressBar(currentStep);
    updateHintCard(currentStep);
    
    // 如果目前不是結束階段，開放學生輸入
    const lastMsg = chatHistory[chatHistory.length - 1];
    if (chatHistory.length === 0 || (lastMsg && lastMsg.role === 'user')) {
      // 重新整理時 AI 還沒回覆：自動補送一次，避免畫面卡住
      dom.chatInput.disabled = true;
      dom.btnSendMessage.disabled = true;
      triggerBotResponse();
    } else if (currentStep !== 'end') {
      dom.chatInput.disabled = false;
      dom.btnSendMessage.disabled = false;
    }
    
    console.log("成功還原對話狀態，避免了算力消耗！");
    return true;
  } catch (e) {
    console.error("還原對話狀態失敗", e);
    clearChatState();
    return false;
  }
}

// ==========================================================================
// 🤖 模型自動偵測 (Google 汰換模型很快，寫死模型名稱遲早會 404)
// ==========================================================================

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const MODEL_CACHE_KEY = 'gemini_model_cache';

// 向 Google 查詢這把金鑰目前可用、且支援 generateContent 的模型，挑一個最適合的
async function detectBestModel() {
  const res = await fetch(`${GEMINI_BASE}/models?pageSize=200&key=${apiKey.trim()}`);
  if (!res.ok) {
    let msg = `無法取得可用模型清單，狀態碼: ${res.status}`;
    try {
      const err = await res.json();
      if (err && err.error && err.error.message) msg += ` - ${err.error.message}`;
    } catch (_) {}
    throw new Error(msg);
  }
  const data = await res.json();

  const candidates = (data.models || [])
    .filter(m => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map(m => m.name.replace('models/', ''))
    // 只要 Gemini 文字模型；排除圖片、語音、嵌入、實驗/預覽等不穩定或用途不符的模型
    .filter(n => n.startsWith('gemini-'))
    .filter(n => !/(image|tts|audio|live|embedding|vision|exp|preview|thinking|computer|robotics|native)/i.test(n));

  if (candidates.length === 0) {
    throw new Error('這把 API 金鑰目前沒有可用的 Gemini 文字模型，請到 Google AI Studio 重新申請金鑰。');
  }

  // 評分：flash（快又便宜）> pro；lite 稍微扣分；版本號越新越好
  const score = (n) => {
    const ver = parseFloat((n.match(/gemini-(\d+(?:\.\d+)?)/) || [])[1] || '0');
    let s = ver * 100;
    if (/flash/.test(n)) s += 50;
    if (/lite/.test(n)) s -= 20;
    if (/-latest$/.test(n)) s += 5;
    if (/-\d{3}$/.test(n)) s -= 1; // 固定版號 (如 -001) 與主名稱同分時，優先用主名稱
    return s;
  };
  candidates.sort((a, b) => score(b) - score(a));

  const chosen = candidates[0];
  localStorage.setItem(MODEL_CACHE_KEY, chosen);
  console.log('🤖 自動選用模型：', chosen, '（候選：', candidates.join(', '), '）');
  return chosen;
}

async function getModel() {
  return localStorage.getItem(MODEL_CACHE_KEY) || await detectBestModel();
}

// 呼叫 Gemini：
// - 學生模式：透過 Cloudflare Worker 後端代理 (/api/chat/:classId)，金鑰完全留在後端
// - 教師模式：使用教師本機金鑰直接呼叫，若模型被下架 (404) 自動重挑模型再試一次
async function callGemini(body, isRetry = false) {
  if (isStudentMode) {
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 35000) : null;
    try {
      const res = await fetch(`${activeBackendUrl}/api/chat/${encodeURIComponent(studentClassId)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: controller ? controller.signal : undefined
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || `API 請求失敗，狀態碼: ${res.status}`);
      }
      return data;
    } catch (err) {
      if (err && err.name === 'AbortError') {
        throw new Error('等待 AI 回應超過 35 秒，請按「🔄 重新開始此角色」或重新發送一次。');
      }
      throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  const model = await getModel();
  const res = await fetch(`${GEMINI_BASE}/models/${model}:generateContent?key=${apiKey.trim()}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });

  if (res.status === 404 && !isRetry) {
    console.warn(`模型 ${model} 已無法使用，重新偵測可用模型...`);
    localStorage.removeItem(MODEL_CACHE_KEY);
    return callGemini(body, true);
  }

  if (!res.ok) {
    let msg = `API 請求失敗，狀態碼: ${res.status}`;
    try {
      const err = await res.json();
      if (err && err.error && err.error.message) msg += ` - ${err.error.message}`;
    } catch (_) {}
    if (res.status === 429) msg += '（請求太頻繁或今日免費額度已用完，請稍等一分鐘再試）';
    throw new Error(msg);
  }

  return res.json();
}

// ==========================================================================
// 🔗 教師班級發佈與學生專屬網址管理
// ==========================================================================

const PUBLISHED_CLASS_KEY = 'hearing_published_class';

function getSavedPublishedClass() {
  try {
    const raw = localStorage.getItem(PUBLISHED_CLASS_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

// 若老師已經產生過班級網址，修改／新增／刪除／匯入議題時自動同步到雲端班級，
// 學生重新整理網址就能立刻看到最新議題，不必老師另外手動按更新！
async function autoSyncPublishedClassIfNeeded() {
  const pub = getSavedPublishedClass();
  if (!pub || !pub.classId || !pub.adminToken || !pub.backendUrl) {
    return '';
  }
  try {
    const res = await fetch(`${normalizeUrl(pub.backendUrl)}/api/class/${encodeURIComponent(pub.classId)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminToken: pub.adminToken,
        issues: issues
      })
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.error || `狀態碼 ${res.status}`);
    }
    return `\n\n☁️ 已自動同步更新至班級「${pub.className || pub.classId}」，學生重新整理就能看到最新議題！`;
  } catch (err) {
    console.warn('自動同步班級失敗', err);
    return `\n\n⚠️ 本機已儲存，但自動同步至班級失敗（${err.message}）。請到「🔗 班級與學生網址」頁籤手動按「🔄 更新目前班級設定」。`;
  }
}

function initShareTabUI() {
  if (!dom.inputBackendUrl) return;
  const savedBackend = localStorage.getItem('hearing_backend_url') || DEFAULT_BACKEND_URL || '';
  dom.inputBackendUrl.value = savedBackend;

  const pub = getSavedPublishedClass();
  if (pub && pub.classId) {
    if (dom.inputClassName) dom.inputClassName.value = pub.className || '';
    renderPublishedClassResult(pub);
  } else {
    if (dom.shareResultBox) dom.shareResultBox.classList.add('hidden');
    if (dom.btnUpdateClass) dom.btnUpdateClass.classList.add('hidden');
    if (dom.btnNewClass) dom.btnNewClass.classList.add('hidden');
  }
  updateKeySourceUI();
}

function updateKeySourceUI() {
  if (!dom.keySourceRadios || !dom.ownerTokenGroup) return;
  const selected = Array.from(dom.keySourceRadios).find(r => r.checked);
  const mode = selected ? selected.value : 'teacher';
  dom.ownerTokenGroup.classList.toggle('hidden', mode !== 'owner');
}

function getSelectedKeySourceMode() {
  if (!dom.keySourceRadios) return 'teacher';
  const selected = Array.from(dom.keySourceRadios).find(r => r.checked);
  return selected ? selected.value : 'teacher';
}

async function testBackendConnection() {
  const backendUrl = normalizeUrl(dom.inputBackendUrl.value);
  if (!backendUrl) {
    dom.backendHealthMsg.textContent = '⚠️ 請先輸入 Cloudflare Worker 網址。';
    return;
  }
  localStorage.setItem('hearing_backend_url', backendUrl);
  dom.backendHealthMsg.textContent = '⏳ 正在測試後端連線...';

  try {
    const res = await fetch(`${backendUrl}/api/health`);
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error('後端回應異常');

    const checks = [
      data.hasKV ? 'KV 正常' : '⚠️ 未綁定 HEARING_KV',
      data.hasEncryption ? '加密金鑰已設定' : '⚠️ 未設定 ENCRYPTION_SECRET',
      data.hasOwnerKey ? '站長金鑰已設定' : '未設定站長金鑰（僅一般老師模式）'
    ];
    dom.backendHealthMsg.textContent = `✅ 連線成功！（${checks.join(' / ')}）`;
  } catch (err) {
    dom.backendHealthMsg.textContent = `❌ 無法連線到後端：${err.message}`;
  }
}

async function publishOrUpdateClass(isUpdate) {
  const backendUrl = normalizeUrl(dom.inputBackendUrl.value || DEFAULT_BACKEND_URL);
  if (!backendUrl) {
    alert('請先填入「後端代理網址（Cloudflare Worker URL）」！');
    return;
  }
  localStorage.setItem('hearing_backend_url', backendUrl);

  const className = (dom.inputClassName.value || '').trim() || '環境議題公聽會';
  const keyMode = getSelectedKeySourceMode();
  const ownerToken = (dom.inputOwnerToken ? dom.inputOwnerToken.value : '').trim();
  const currentApiKey = (dom.inputApiKey ? dom.inputApiKey.value : apiKey).trim();

  // 先同步儲存老師輸入的本機金鑰（若採個人金鑰模式）
  if (keyMode === 'teacher' && currentApiKey && currentApiKey !== apiKey) {
    apiKey = currentApiKey;
    localStorage.setItem('gemini_api_key', apiKey);
    checkApiKeyStatus();
  }

  const payload = { className, issues };

  if (keyMode === 'owner') {
    if (!ownerToken && !isUpdate) {
      alert('請輸入站長通行碼（OWNER_TOKEN）。');
      return;
    }
    if (ownerToken) payload.ownerToken = ownerToken;
  } else {
    if ((!currentApiKey || currentApiKey.length <= 10) && !isUpdate) {
      alert('請先在「🔑 Gemini API 金鑰」頁籤輸入您自己的 Gemini API 金鑰！');
      return;
    }
    if (currentApiKey && currentApiKey.length > 10) {
      payload.apiKey = currentApiKey;
    }
  }

  const targetBtn = isUpdate ? dom.btnUpdateClass : dom.btnPublishClass;
  const origLabel = targetBtn.textContent;
  targetBtn.disabled = true;
  targetBtn.textContent = isUpdate ? '⏳ 更新中...' : '⏳ 建立中...';

  try {
    let pub = getSavedPublishedClass();
    let res;
    if (isUpdate && pub && pub.classId && pub.adminToken) {
      payload.adminToken = pub.adminToken;
      res = await fetch(`${backendUrl}/api/class/${encodeURIComponent(pub.classId)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } else {
      res = await fetch(`${backendUrl}/api/class`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.error || `請求失敗（狀態碼 ${res.status}）`);
    }

    const saved = isUpdate
      ? { ...pub, className: data.className || className, backendUrl }
      : { classId: data.classId, adminToken: data.adminToken, className: data.className || className, backendUrl };

    localStorage.setItem(PUBLISHED_CLASS_KEY, JSON.stringify(saved));
    renderPublishedClassResult(saved);
    alert(isUpdate ? '✅ 班級課程設定已更新！原本的學生網址繼續有效。' : '🎉 學生專屬網址已產生！可以複製網址或投影 QR Code 給學生使用。');
  } catch (err) {
    alert(`操作失敗：${err.message}`);
  } finally {
    targetBtn.disabled = false;
    targetBtn.textContent = origLabel;
  }
}

function buildStudentUrl(classId, backendUrl) {
  const base = `${window.location.origin}${window.location.pathname}`;
  const params = new URLSearchParams();
  params.set('class', classId);
  // 若程式碼中尚未寫死預設後端，就把後端網址附在參數裡（裡面沒有金鑰，只有公開的 Worker 網址）
  if (!DEFAULT_BACKEND_URL || normalizeUrl(DEFAULT_BACKEND_URL) !== normalizeUrl(backendUrl)) {
    params.set('api', normalizeUrl(backendUrl));
  }
  return `${base}?${params.toString()}`;
}

function renderPublishedClassResult(pub) {
  if (!dom.shareResultBox) return;
  const studentUrl = buildStudentUrl(pub.classId, pub.backendUrl);

  dom.shareResultBox.classList.remove('hidden');
  dom.shareClassId.textContent = pub.classId;
  dom.shareStudentUrl.value = studentUrl;
  dom.linkPreviewStudent.href = studentUrl;
  dom.shareAdminToken.value = pub.adminToken || '';

  // 產生 QR Code
  if (dom.shareQrImg) {
    dom.shareQrImg.src = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(studentUrl)}`;
  }

  if (dom.btnUpdateClass) dom.btnUpdateClass.classList.remove('hidden');
  if (dom.btnNewClass) dom.btnNewClass.classList.remove('hidden');
}

function resetPublishedClassUI() {
  if (!confirm('確定要建立一個全新的班級代碼嗎？（原本班級的學生網址仍可繼續使用，只是此瀏覽器將改為管理新班級）')) {
    return;
  }
  localStorage.removeItem(PUBLISHED_CLASS_KEY);
  if (dom.shareResultBox) dom.shareResultBox.classList.add('hidden');
  if (dom.btnUpdateClass) dom.btnUpdateClass.classList.add('hidden');
  if (dom.btnNewClass) dom.btnNewClass.classList.add('hidden');
}

async function copyToClipboard(text, btnEl) {
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    const orig = btnEl.textContent;
    btnEl.textContent = '✅ 已複製';
    setTimeout(() => { btnEl.textContent = orig; }, 1500);
  } catch (_) {
    prompt('請手動複製以下內容：', text);
  }
}
