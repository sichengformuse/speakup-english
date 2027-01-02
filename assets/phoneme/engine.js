/* SpeakUp phoneme engine.
   Acoustic model: OpenGOP HuBERT-base selective-int8 encoder + Mini-GOPT
   scorer (Apache-2.0, hoangkhaiminh/opengop-hubert-base-int8), lazy-loaded
   in hubert-chunk-*.js; the smaller DistilHuBERT model in chunk-*.js is the
   automatic fallback if the bigger model cannot load on this device. Pronunciations: CMUdict subset
   (BSD-2-Clause) plus morphology and letter-to-sound fallback. Alignment,
   GOP-AF and feature construction follow the OpenGOP browser reference.
   Everything runs on this device; no audio or model request leaves it. */
(function(){
"use strict";
var PHONES=["AA","AE","AH","AO","AW","AY","B","CH","D","DH","EH","ER","EY","F","G","HH","IH","IY","JH","K","L","M","N","NG","OW","OY","P","R","S","SH","T","TH","UH","UW","V","W","Y","Z","ZH"];
var BLANK=0,SIL=1,UNK=2,PHONE_OFFSET=3,VOCAB=42,NEG=-1e30;
var PHONE_ID={"<blk>":0,"<sil>":1,"<unk>":2};
PHONES.forEach(function(p,i){PHONE_ID[p]=PHONE_OFFSET+i});
var VOWELS={AA:1,AE:1,AH:1,AO:1,AW:1,AY:1,EH:1,ER:1,EY:1,IH:1,IY:1,OW:1,OY:1,UH:1,UW:1};
var IPA={AA:"ɑː",AE:"æ",AH:"ʌ",AO:"ɔː",AW:"aʊ",AY:"aɪ",B:"b",CH:"tʃ",D:"d",DH:"ð",EH:"ɛ",ER:"ɜːr",EY:"eɪ",F:"f",G:"ɡ",HH:"h",IH:"ɪ",IY:"iː",JH:"dʒ",K:"k",L:"l",M:"m",N:"n",NG:"ŋ",OW:"oʊ",OY:"ɔɪ",P:"p",R:"r",S:"s",SH:"ʃ",T:"t",TH:"θ",UH:"ʊ",UW:"uː",V:"v",W:"w",Y:"j",Z:"z",ZH:"ʒ"};
var ALIASES={AX:"AH",AXR:"ER",IX:"IH",UX:"UW",EL:"L",EM:"M",EN:"N",DX:"D",NX:"N",Q:"T",WH:"W",H:"HH"};
var MANUAL={
"archivist's":["AA1 R K AH0 V IH0 S T S"],"bioluminescence":["B AY2 OW0 L UW2 M AH0 N EH1 S AH0 N S"],
"burdock":["B ER1 D AA2 K"],"chatbot":["CH AE1 T B AA2 T"],"emptinesses":["EH1 M P T IY0 N AH0 S IH0 Z"],
"feen":["F IY1 N"],"fertiliser":["F ER1 T AH0 L AY2 Z ER0"],"globalisation":["G L OW2 B AH0 L IH0 Z EY1 SH AH0 N"],
"grazers":["G R EY1 Z ER0 Z"],"heatwaves":["HH IY1 T W EY2 V Z"],"mangroves":["M AE1 NG G R OW2 V Z"],
"mapmaker":["M AE1 P M EY2 K ER0"],"restorer's":["R IH0 S T AO1 R ER0 Z"],"rewilding":["R IY0 W AY1 L D IH0 NG"],
"romanticising":["R OW0 M AE1 N T IH0 S AY2 Z IH0 NG"],"strenth":["S T R EH1 N TH"],"stretchy":["S T R EH1 CH IY0"],
"sustainably":["S AH0 S T EY1 N AH0 B L IY0"],"synchronises":["S IH1 NG K R AH0 N AY2 Z IH0 Z"],
"translator's":["T R AE0 N S L EY1 T ER0 Z"],"understimulated":["AH2 N D ER0 S T IH1 M Y AH0 L EY2 T IH0 D"],
"unobserved":["AH2 N AH0 B Z ER1 V D"],"untranslatable":["AH2 N T R AE0 N S L EY1 T AH0 B AH0 L"],
/* sonoro-g2p-class-v1: work/tech/common words missing from dict subset */
"email":["IY1 M EY2 L"],"emails":["IY1 M EY2 L Z"],"e-mail":["IY1 M EY2 L"],"mail":["M EY1 L"],"acra":["AA1 K R AH0"],"address":["AE1 D R EH2 S"],"agree":["AH0 G R IY1"],"arrange":["ER0 EY1 N JH"],"arrangement":["ER0 EY1 N JH M AH0 N T"],"annual":["AE1 N Y UW0 AH0 L"],"assets":["AE1 S EH2 T S"],"audit":["AO1 D AH0 T"],"auditor":["AO1 D AH0 T ER0"],"bank":["B AE1 NG K"],"brought":["B R AO1 T"],"card":["K AA1 R D"],"chase":["CH EY1 S"],"check":["CH EH1 K"],"client":["K L AY1 AH0 N T"],"clients":["K L AY1 AH0 N T S"],"company":["K AH1 M P AH0 N IY0"],"confirm":["K AH0 N F ER1 M"],"confirmation":["K AA2 N F ER0 M EY1 SH AH0 N"],"constitution":["K AA2 N S T AH0 T UW1 SH AH0 N"],"convenient":["K AH0 N V IY1 N Y AH0 N T"],"copy":["K AA1 P IY0"],"corporate":["K AO1 R P ER0 AH0 T"],"date":["D EY1 T"],"deadline":["D EH1 D L AY2 N"],"deadlines":["D EH1 D L AY2 N Z"],"debts":["D EH1 T S"],"director":["D ER0 EH1 K T ER0"],"directors":["D ER0 EH1 K T ER0 Z"],"discuss":["D IH0 S K AH1 S"],"document":["D AA1 K Y AH0 M AH0 N T"],"documents":["D AA1 K Y AH0 M AH0 N T S"],"due":["D UW1"],"expenses":["IH0 K S P EH1 N S AH0 Z"],"fees":["F IY1 Z"],"file":["F AY1 L"],"filed":["F AY1 L D"],"filing":["F AY1 L IH0 NG"],"financial":["F AH0 N AE1 N SH AH0 L"],"folder":["F OW1 L D ER0"],"free":["F R IY1"],"friday":["F R AY1 D EY2"],"identity":["AY0 D EH1 N T AH0 T IY0"],"include":["IH0 N K L UW1 D"],"income":["IH1 N K AH2 M"],"kept":["K EH1 P T"],"late":["L EY1 T"],"latest":["L EY1 T AH0 S T"],"lead":["L IY1 D"],"legal":["L IY1 G AH0 L"],"list":["L IH1 S T"],"loss":["L AO1 S"],"main":["M EY1 N"],"meeting":["M IY1 T IH0 NG"],"meetings":["M IY1 T IH0 NG Z"],"minutes":["M IH1 N AH0 T S"],"money":["M AH1 N IY0"],"name":["N EY1 M"],"nominee":["N AA2 M AH0 N IY1"],"number":["N AH1 M B ER0"],"o'clock":["AH0 K L AA1 K"],"office":["AO1 F AH0 S"],"official":["AH0 F IH1 SH AH0 L"],"order":["AO1 R D ER0"],"owners":["OW1 N ER0 Z"],"passport":["P AE1 S P AO2 R T"],"penalty":["P EH1 N AH0 L T IY0"],"prepare":["P R IH0 P EH1 R"],"private":["P R AY1 V AH0 T"],"profit":["P R AA1 F AH0 T"],"receive":["R AH0 S IY1 V"],"received":["R AH0 S IY1 V D"],"receiving":["R AH0 S IY1 V IH0 NG"],"reply":["R IH0 P L AY1"],"requirement":["R IH0 K W AY1 R M AH0 N T"],"resolution":["R EH2 Z AH0 L UW1 SH AH0 N"],"resolutions":["R EH2 Z AH0 L UW1 SH AH0 N Z"],"review":["R IH0 V Y UW1"],"save":["S EY1 V"],"saves":["S EY1 V Z"],"secretary":["S EH1 K R AH0 T EH2 R IY0"],"secretarial":["S EH2 K R AH0 T EH1 R IY0 AH0 L"],"send":["S EH1 N D"],"seven":["S EH1 V AH0 N"],"shareholder":["SH EH1 R HH OW2 L D ER0"],"shareholders":["SH EH1 R HH OW2 L D ER0 Z"],"sign":["S AY1 N"],"signature":["S IH1 G N AH0 CH ER0"],"signatures":["S IH1 G N AH0 CH ER0 Z"],"signed":["S AY1 N D"],"singapore":["S IH1 NG AH0 P AO2 R"],"statement":["S T EY1 T M AH0 N T"],"statements":["S T EY1 T M AH0 N T S"],"tell":["T EH1 L"],"ten":["T EH1 N"],"thursday":["TH ER1 Z D EY2"],"tidy":["T AY1 D IY0"],"register":["R EH1 JH AH0 S T ER0"],"registered":["R EH1 JH AH0 S T ER0 D"],"invoice":["IH1 N V OY2 S"],"receipt":["R IH0 S IY1 T"],"certified":["S ER1 T AH0 F AY2 D"],"submit":["S AH0 B M IH1 T"],"overdue":["OW2 V ER0 D UW1"],"extension":["IH0 K S T EH1 N SH AH0 N"],"reminder":["R IY0 M AY1 N D ER0"],"schedule":["S K EH1 JH UW0 L"],"reschedule":["R IY0 S K EH1 JH UW0 L"],"overseas":["OW2 V ER0 S IY1 Z"],"online":["AA1 N L AY2 N"],"website":["W EH1 B S AY2 T"],"internet":["IH1 N T ER0 N EH2 T"],"computer":["K AH0 M P Y UW1 T ER0"],"phone":["F OW1 N"],"mobile":["M OW1 B AH0 L"],"message":["M EH1 S AH0 JH"],"messages":["M EH1 S AH0 JH AH0 Z"],"account":["AH0 K AW1 N T"],"password":["P AE1 S W ER2 D"],"username":["Y UW1 Z ER0 N EY2 M"],"login":["L AO1 G IH2 N"],"app":["AE1 P"],"application":["AE2 P L AH0 K EY1 SH AH0 N"],"software":["S AO1 F T W EH2 R"],"download":["D AW1 N L OW2 D"],"upload":["AH1 P L OW2 D"],"video":["V IH1 D IY0 OW0"],"audio":["AO1 D IY0 OW2"],"photo":["F OW1 T OW2"],"picture":["P IH1 K CH ER0"],"practice":["P R AE1 K T AH0 S"],"practise":["P R AE1 K T AH0 S"],"pronunciation":["P R AH0 N AH2 N S IY0 EY1 SH AH0 N"],"pronounce":["P R AH0 N AW1 N S"],"language":["L AE1 NG G W AH0 JH"],"english":["IH1 NG G L IH0 SH"],"chinese":["CH AY0 N IY1 Z"],"spanish":["S P AE1 N IH0 SH"],"sentence":["S EH1 N T AH0 N S"],"sentences":["S EH1 N T AH0 N S AH0 Z"],"passage":["P AE1 S AH0 JH"],"passages":["P AE1 S AH0 JH AH0 Z"],"scene":["S IY1 N"],"scenes":["S IY1 N Z"],"listen":["L IH1 S AH0 N"],"speak":["S P IY1 K"],"read":["R IY1 D"],"reading":["R IY1 D IH0 NG"],"write":["R AY1 T"],"learn":["L ER1 N"],"study":["S T AH1 D IY0"],"school":["S K UW1 L"],"teacher":["T IY1 CH ER0"],"student":["S T UW1 D AH0 N T"],"business":["B IH1 Z N AH0 S"],"customer":["K AH1 S T AH0 M ER0"],"price":["P R AY1 S"],"organisation":["AO2 R G AH0 N IH0 Z EY1 SH AH0 N"],"organization":["AO2 R G AH0 N IH0 Z EY1 SH AH0 N"],"organise":["AO1 R G AH0 N AY2 Z"],"organize":["AO1 R G AH0 N AY2 Z"],"organising":["AO1 R G AH0 N AY2 Z IH0 NG"],"organizing":["AO1 R G AH0 N AY2 Z IH0 NG"],"certificate":["S ER0 T IH1 F IH0 K AH0 T"],"certificates":["S ER0 T IH1 F IH0 K AH0 T S"],"licence":["L AY1 S AH0 N S"],"license":["L AY1 S AH0 N S"],"registration":["R EH2 JH AH0 S T R EY1 SH AH0 N"],"shareholders'":["SH EH1 R HH OW2 L D ER0 Z"],"director's":["D ER0 EH1 K T ER0 Z"],"directors'":["D ER0 EH1 K T ER0 Z"],"monday":["M AH1 N D EY2"],"tuesday":["T UW1 Z D EY2"],"wednesday":["W EH1 N Z D EY2"],"saturday":["S AE1 T ER0 D EY2"],"sunday":["S AH1 N D EY2"],"january":["JH AE1 N Y UW0 EH2 R IY0"],"february":["F EH1 B R UW0 EH2 R IY0"],"march":["M AA1 R CH"],"april":["EY1 P R AH0 L"],"june":["JH UW1 N"],"july":["JH UW0 L AY1"],"august":["AO1 G AH0 S T"],"september":["S EH0 P T EH1 M B ER0"],"october":["AA0 K T OW1 B ER0"],"november":["N OW0 V EH1 M B ER0"],"december":["D IH0 S EH1 M B ER0"]};
var DICT={"i":["AY1"],"me":["M IY1"],"him":["HH IH1 M","IH0 M"],"my":["M AY1"],"his":["HH IH1 Z","IH0 Z"],"am":["AE1 M","AH0 M"],"shall":["SH AE1 L"],"might":["M AY1 T"],"here":["HH IH1 R"],"whom":["HH UW1 M"],"such":["S AH1 CH"],"yesterday":["Y EH1 S T ER0 D EY2"],"yes":["Y EH1 S"],"hello":["HH AH0 L OW1"],"morning":["M AO1 R N IH0 NG"],"a":["AH0","EY1"],"about":["AH0 B AW1 T"],"above":["AH0 B AH1 V"],"absorb":["AH0 B Z AO1 R B"],"absorbed":["AH0 B Z AO1 R B D"],"abundance":["AH0 B AH1 N D AH0 N S"],"accelerant":["AE0 K S EH1 L ER0 AH0 N T"],"accommodate":["AH0 K AA1 M AH0 D EY2 T"],"accumulate":["AH0 K Y UW1 M Y AH0 L EY2 T"],"accumulates":["AH0 K Y UW1 M Y AH0 L EY2 T S"],"accurate":["AE1 K Y ER0 AH0 T"],"accurately":["AE1 K Y ER0 AH0 T L IY0"],"achievement":["AH0 CH IY1 V M AH0 N T"],"achievements":["AH0 CH IY1 V M AH0 N T S"],"acidic":["AH0 S IH1 D IH0 K"],"across":["AH0 K R AO1 S"],"act":["AE1 K T"],"action":["AE1 K SH AH0 N"],"activity":["AE0 K T IH1 V AH0 T IY0","AE0 K T IH1 V IH0 T IY0"],"acts":["AE1 K T S","AE1 K S"],"actually":["AE1 K CH UW2 AH0 L IY0","AE1 K CH L IY0","AE1 K SH AH0 L IY0"],"add":["AE1 D"],"added":["AE1 D AH0 D","AE1 D IH0 D"],"adding":["AE1 D IH0 NG"],"admit":["AH0 D M IH1 T"],"admitting":["AE0 D M IH1 T IH0 NG","AH0 D M IH1 T IH0 NG"],"after":["AE1 F T ER0"],"afternoon":["AE2 F T ER0 N UW1 N"],"afterwards":["AE1 F T ER0 W ER0 D Z"],"again":["AH0 G EH1 N","AH0 G EY1 N"],"against":["AH0 G EH1 N S T","AH0 G EY1 N S T"],"aggressive":["AH0 G R EH1 S IH0 V"],"ago":["AH0 G OW1"],"agreed":["AH0 G R IY1 D"],"agreement":["AH0 G R IY1 M AH0 N T"],"aim":["EY1 M"],"air":["EH1 R"],"airports":["EH1 R P AO2 R T S"],"alert":["AH0 L ER1 T"],"algae":["AE1 L JH IY0"],"alive":["AH0 L AY1 V"],"all":["AO1 L"],"allow":["AH0 L AW1"],"allowed":["AH0 L AW1 D"],"almost":["AO1 L M OW2 S T"],"alone":["AH0 L OW1 N"],"along":["AH0 L AO1 NG"],"already":["AO0 L R EH1 D IY0","AO0 R EH1 D IY0"],"also":["AO1 L S OW0"],"although":["AO2 L DH OW1"],"always":["AO1 L W EY2 Z","AO1 L W IY0 Z"],"amateur":["AE1 M AH0 T ER2","AE1 M AH0 CH ER2"],"amount":["AH0 M AW1 N T"],"an":["AE1 N","AH0 N"],"analysis":["AH0 N AE1 L AH0 S AH0 S","AH0 N AE1 L IH0 S IH0 S"],"ancient":["EY1 N CH AH0 N T","EY1 N SH AH0 N T"],"and":["AH0 N D","AE1 N D"],"animals":["AE1 N AH0 M AH0 L Z"],"annotate":["AE1 N AH0 T EY2 T"],"anonymous":["AH0 N AA1 N AH0 M AH0 S"],"another":["AH0 N AH1 DH ER0"],"answer":["AE1 N S ER0"],"answerable":["AE1 N S ER0 AH0 B AH0 L"],"answers":["AE1 N S ER0 Z"],"any":["EH1 N IY0"],"anything":["EH1 N IY0 TH IH2 NG"],"appear":["AH0 P IH1 R"],"appeared":["AH0 P IH1 R D"],"applied":["AH0 P L AY1 D"],"approach":["AH0 P R OW1 CH"],"aqueducts":["AE1 K W AH0 D AH2 K T S"],"arch":["AA1 R CH"],"arches":["AA1 R CH AH0 Z","AA1 R CH IH0 Z"],"archive":["AA1 R K AY2 V"],"archives":["AA1 R K AY2 V Z"],"archivist":["AA1 R K AH0 V IH0 S T","AA1 R K AY0 V IH0 S T"],"are":["AA1 R","ER0"],"argue":["AA1 R G Y UW0"],"argued":["AA1 R G Y UW0 D"],"argument":["AA1 R G Y AH0 M AH0 N T"],"arguments":["AA1 R G Y AH0 M AH0 N T S"],"armies":["AA1 R M IY0 Z"],"around":["ER0 AW1 N D","ER0 AW1 N"],"arrive":["ER0 AY1 V"],"arrived":["ER0 AY1 V D"],"arrives":["ER0 AY1 V Z"],"art":["AA1 R T"],"artist":["AA1 R T AH0 S T","AA1 R T IH0 S T"],"as":["AE1 Z","EH1 Z"],"ask":["AE1 S K"],"asked":["AE1 S K T","AE1 S T"],"asking":["AE1 S K IH0 NG"],"asks":["AE1 S K S"],"assembles":["AH0 S EH1 M B AH0 L Z"],"assistant":["AH0 S IH1 S T AH0 N T"],"assists":["AH0 S IH1 S T S"],"assuming":["AH0 S UW1 M IH0 NG"],"assumptions":["AH0 S AH1 M P SH AH0 N Z"],"astronomical":["AE2 S T R AH0 N AA1 M IH0 K AH0 L"],"at":["AE1 T"],"atmosphere":["AE1 T M AH0 S F IH2 R"],"attacked":["AH0 T AE1 K T"],"attention":["AH0 T EH1 N SH AH0 N"],"attract":["AH0 T R AE1 K T"],"author's":["AO1 TH ER0 Z"],"authors":["AO1 TH ER0 Z"],"autonomous":["AO0 T AA1 N AH0 M AH0 S"],"available":["AH0 V EY1 L AH0 B AH0 L"],"avoid":["AH0 V OY1 D"],"avoiding":["AH0 V OY1 D IH0 NG"],"awarded":["AH0 W AO1 R D IH0 D"],"away":["AH0 W EY1"],"back":["B AE1 K"],"bacteria":["B AE0 K T IH1 R IY0 AH0"],"bad":["B AE1 D"],"bags":["B AE1 G Z"],"baker":["B EY1 K ER0"],"bakery":["B EY1 K ER0 IY0"],"balance":["B AE1 L AH0 N S"],"bandits":["B AE1 N D AH0 T S"],"bare":["B EH1 R"],"barrier":["B AE1 R IY0 ER0","B EH1 R IY0 ER0"],"basics":["B EY1 S IH0 K S"],"battle":["B AE1 T AH0 L"],"be":["B IY1","B IY0"],"bear":["B EH1 R"],"beautiful":["B Y UW1 T AH0 F AH0 L"],"beavers":["B IY1 V ER0 Z"],"because":["B IH0 K AO1 Z","B IH0 K AH1 Z","B IH0 K AA1 Z","B IH0 K AH0 Z"],"become":["B IH0 K AH1 M"],"becomes":["B IH0 K AH1 M Z"],"becoming":["B IH0 K AH1 M IH0 NG"],"bed":["B EH1 D"],"beds":["B EH1 D Z"],"been":["B IH1 N","B AH0 N","B IH0 N"],"bees":["B IY1 Z"],"before":["B IH0 F AO1 R","B IY2 F AO1 R"],"began":["B IH0 G AE1 N","B IY0 G AE1 N"],"begin":["B IH0 G IH1 N"],"beginning":["B IH0 G IH1 N IH0 NG"],"behind":["B IH0 HH AY1 N D"],"being":["B IY1 IH0 NG"],"below":["B IH0 L OW1","B IY0 L OW1"],"bench":["B EH1 N CH"],"beneath":["B IH0 N IY1 TH"],"benefits":["B EH1 N AH0 F IH0 T S"],"berries":["B EH1 R IY0 Z"],"beside":["B IH0 S AY1 D","B IY2 S AY1 D"],"best":["B EH1 S T"],"better":["B EH1 T ER0"],"between":["B IH0 T W IY1 N","B IY0 T W IY1 N"],"beyond":["B IH0 AA1 N D","B IY2 AO1 N D","B IH0 AO1 N D"],"big":["B IH1 G"],"bike":["B AY1 K"],"bills":["B IH1 L Z"],"bind":["B AY1 N D"],"biodiversity":["B AY2 OW0 D AY0 V ER1 S AH0 T IY0"],"birds":["B ER1 D Z"],"blank":["B L AE1 NG K"],"body":["B AA1 D IY0"],"boldly":["B OW1 L D L IY0"],"book":["B UH1 K"],"books":["B UH1 K S"],"borders":["B AO1 R D ER0 Z"],"boredom":["B AO1 R D AH0 M"],"born":["B AO1 R N"],"both":["B OW1 TH"],"bottles":["B AA1 T AH0 L Z"],"bought":["B AA1 T","B AO1 T"],"boundaries":["B AW1 N D ER0 IY0 Z","B AW1 N D R IY0 Z"],"brain":["B R EY1 N"],"break":["B R EY1 K"],"breaking":["B R EY1 K IH0 NG"],"breathing":["B R IY1 DH IH0 NG"],"bridge":["B R IH1 JH"],"bridges":["B R IH1 JH AH0 Z","B R IH1 JH IH0 Z"],"bright":["B R AY1 T"],"bring":["B R IH1 NG"],"brittle":["B R IH1 T AH0 L"],"broken":["B R OW1 K AH0 N"],"brother":["B R AH1 DH ER0"],"build":["B IH1 L D"],"builders":["B IH1 L D ER0 Z"],"buildings":["B IH1 L D IH0 NG Z"],"built":["B IH1 L T"],"burned":["B ER1 N D"],"burning":["B ER1 N IH0 NG"],"bury":["B EH1 R IY0"],"busy":["B IH1 Z IY0"],"but":["B AH1 T"],"butterflies":["B AH1 T ER0 F L AY2 Z"],"buys":["B AY1 Z"],"buzzing":["B AH1 Z IH0 NG"],"by":["B AY1"],"cabins":["K AE1 B AH0 N Z"],"cable":["K EY1 B AH0 L"],"cables":["K EY1 B AH0 L Z"],"calculation":["K AE2 L K Y AH0 L EY1 SH AH0 N"],"call":["K AO1 L"],"called":["K AO1 L D"],"calm":["K AA1 M","K AA1 L M"],"came":["K EY1 M"],"cameras":["K AE1 M ER0 AH0 Z","K AE1 M R AH0 Z"],"can":["K AE1 N","K AH0 N"],"cannot":["K AE1 N AA0 T","K AH0 N AA1 T"],"canvas":["K AE1 N V AH0 S"],"capable":["K EY1 P AH0 B AH0 L"],"capital":["K AE1 P AH0 T AH0 L","K AE1 P IH0 T AH0 L"],"carbon":["K AA1 R B AH0 N"],"care":["K EH1 R"],"carefully":["K EH1 R F AH0 L IY0"],"carried":["K AE1 R IY0 D","K EH1 R IY0 D"],"carry":["K AE1 R IY0","K EH1 R IY0"],"carrying":["K AE1 R IY0 IH0 NG","K EH1 R IY0 IH0 NG"],"cars":["K AA1 R Z","K AA1 Z"],"carts":["K AA1 R T S"],"cat":["K AE1 T"],"catch":["K AE1 CH"],"caused":["K AA1 Z D","K AO1 Z D"],"cease":["S IY1 S"],"celebrated":["S EH1 L AH0 B R EY2 T IH0 D"],"central":["S EH1 N T R AH0 L"],"centre":["S EH1 N T ER0"],"centuries":["S EH1 N CH ER0 IY0 Z"],"century":["S EH1 N CH ER0 IY0"],"certain":["S ER1 T AH0 N"],"certainty":["S ER1 T AH0 N T IY0"],"chain":["CH EY1 N"],"challenge":["CH AE1 L AH0 N JH"],"chamber":["CH EY1 M B ER0"],"chance":["CH AE1 N S"],"change":["CH EY1 N JH"],"changed":["CH EY1 N JH D"],"changes":["CH EY1 N JH AH0 Z","CH EY1 N JH IH0 Z"],"cheap":["CH IY1 P"],"cheaper":["CH IY1 P ER0"],"cheapest":["CH IY1 P AH0 S T"],"checks":["CH EH1 K S"],"chemical":["K EH1 M AH0 K AH0 L","K EH1 M IH0 K AH0 L"],"chemicals":["K EH1 M IH0 K AH0 L Z"],"childhood":["CH AY1 L D HH UH2 D"],"children":["CH IH1 L D R AH0 N"],"choices":["CH OY1 S AH0 Z","CH OY1 S IH0 Z"],"choir":["K W AY1 ER0"],"choosing":["CH UW1 Z IH0 NG"],"chose":["CH OW1 Z"],"circumstances":["S ER1 K AH0 M S T AE2 N S AH0 Z","S ER1 K AH0 M S T AE2 N S IH0 Z"],"cities":["S IH1 T IY0 Z"],"citizens":["S IH1 T AH0 Z AH0 N Z","S IH1 T IH0 Z AH0 N Z"],"city":["S IH1 T IY0"],"classrooms":["K L AE1 S R UW2 M Z"],"clean":["K L IY1 N"],"cleaner":["K L IY1 N ER0"],"cleaning":["K L IY1 N IH0 NG"],"clear":["K L IH1 R"],"cleared":["K L IH1 R D"],"clearer":["K L IH1 R ER0"],"climate":["K L AY1 M AH0 T","K L AY1 M IH0 T"],"closer":["K L OW1 S ER0","K L OW1 Z ER0"],"coaches":["K OW1 CH IH0 Z"],"coal":["K OW1 L"],"coast":["K OW1 S T"],"coastline":["K OW1 S T L AY2 N"],"coasts":["K OW1 S T S"],"cold":["K OW1 L D"],"collapse":["K AH0 L AE1 P S"],"collect":["K AH0 L EH1 K T"],"collecting":["K AH0 L EH1 K T IH0 NG"],"collective":["K AH0 L EH1 K T IH0 V"],"colour":["K AH1 L ER0"],"combine":["K AA1 M B AY0 N","K AH0 M B AY1 N"],"come":["K AH1 M"],"comes":["K AH1 M Z"],"comfortable":["K AH1 M F ER0 T AH0 B AH0 L"],"comfortably":["K AH1 M F ER0 T AH0 B L IY0"],"commemorate":["K AH0 M EH1 M ER0 EY2 T"],"commitments":["K AH0 M IH1 T M AH0 N T S"],"committees":["K AH0 M IH1 T IY0 Z"],"commodities":["K AH0 M AA1 D AH0 T IY0 Z"],"common":["K AA1 M AH0 N"],"commons":["K AA1 M AH0 N Z"],"communicate":["K AH0 M Y UW1 N AH0 K EY2 T"],"communities":["K AH0 M Y UW1 N AH0 T IY0 Z","K AH0 M Y UW1 N IH0 T IY0 Z"],"community":["K AH0 M Y UW1 N AH0 T IY0","K AH0 M Y UW1 N IH0 T IY0"],"companies":["K AH1 M P AH0 N IY2 Z"],"compass":["K AH1 M P AH0 S"],"compensation":["K AA2 M P AH0 N S EY1 SH AH0 N"],"competence":["K AA1 M P AH0 T IH0 N S"],"complete":["K AH0 M P L IY1 T"],"complicate":["K AA1 M P L AH0 K EY2 T"],"computer":["K AH0 M P Y UW1 T ER0"],"concealing":["K AH0 N S IY1 L IH0 NG"],"conclusions":["K AH0 N K L UW1 ZH AH0 N Z"],"concrete":["K AH0 N K R IY1 T","K AA1 N K R IY0 T"],"conditions":["K AH0 N D IH1 SH AH0 N Z"],"cones":["K OW1 N Z"],"confident":["K AA1 N F AH0 D AH0 N T"],"conflicts":["K AH0 N F L IH1 K T S","K AA1 N F L IH0 K T S","K AH0 N F L IH1 K S","K AA1 N F L IH0 K S"],"confront":["K AH0 N F R AH1 N T"],"confusion":["K AH0 N F Y UW1 ZH AH0 N"],"connect":["K AH0 N EH1 K T"],"consent":["K AH0 N S EH1 N T"],"consequential":["K AA2 N S AH0 K W EH1 N SH AH0 L"],"conservation":["K AA2 N S ER0 V EY1 SH AH0 N"],"conservators":["K AH0 N S ER1 V AH0 T ER0 Z"],"containers":["K AH0 N T EY1 N ER0 Z"],"contains":["K AH0 N T EY1 N Z"],"contemporary":["K AH0 N T EH1 M P ER0 EH2 R IY0"],"continent":["K AA1 N T AH0 N AH0 N T"],"continents":["K AA1 N T AH0 N AH0 N T S"],"contrast":["K AA1 N T R AE0 S T","K AH0 N T R AE1 S T"],"conversation":["K AA2 N V ER0 S EY1 SH AH0 N"],"converts":["K AA1 N V ER0 T S","K AH0 N V ER1 T S"],"cooler":["K UW1 L ER0"],"cools":["K UW1 L Z"],"cooperation":["K OW0 AA2 P ER0 EY1 SH AH0 N","K W AA2 P ER0 EY1 SH AH0 N","K W AO2 P ER0 EY1 SH AH0 N"],"copied":["K AA1 P IY0 D"],"copies":["K AA1 P IY0 Z"],"coral":["K AO1 R AH0 L"],"corals":["K AO1 R AH0 L Z"],"core":["K AO1 R"],"corn":["K AO1 R N"],"corner":["K AO1 R N ER0"],"correct":["K ER0 EH1 K T"],"correctly":["K ER0 EH1 K T L IY0"],"corruption":["K ER0 AH1 P SH AH0 N"],"cost":["K AA1 S T","K AO1 S T"],"costs":["K AA1 S T S","K AO1 S T S"],"could":["K UH1 D"],"council":["K AW1 N S AH0 L"],"country":["K AH1 N T R IY0"],"course":["K AO1 R S"],"crabs":["K R AE1 B Z"],"cracks":["K R AE1 K S"],"creativity":["K R IY2 EY0 T IH1 V AH0 T IY0"],"creatures":["K R IY1 CH ER0 Z"],"credibility":["K R EH2 D AH0 B IH1 L IH0 T IY0"],"credible":["K R EH1 D AH0 B AH0 L"],"crew":["K R UW1"],"crisis":["K R AY1 S AH0 S"],"crisp":["K R IH1 S P"],"crisps":["K R IH1 S P S"],"critics":["K R IH1 T IH0 K S"],"cross":["K R AO1 S"],"crossed":["K R AO1 S T"],"crowded":["K R AW1 D AH0 D","K R AW1 D IH0 D"],"cruelty":["K R UW1 L T IY0","K R UW1 AH0 L T IY0"],"crushing":["K R AH1 SH IH0 NG"],"cultural":["K AH1 L CH ER0 AH0 L"],"culture":["K AH1 L CH ER0"],"culture's":["K AH1 L CH ER0 Z"],"cultures":["K AH1 L CH ER0 Z"],"curate":["K Y UH1 R AH0 T"],"curious":["K Y UH1 R IY0 AH0 S"],"currency":["K ER1 AH0 N S IY0"],"currents":["K ER1 AH0 N T S"],"curve":["K ER1 V"],"cut":["K AH1 T"],"cycle":["S AY1 K AH0 L"],"cynical":["S IH1 N IH0 K AH0 L"],"damage":["D AE1 M AH0 JH","D AE1 M IH0 JH"],"damaged":["D AE1 M AH0 JH D","D AE1 M IH0 JH D"],"danger":["D EY1 N JH ER0"],"data":["D EY1 T AH0","D AE1 T AH0"],"day":["D EY1"],"days":["D EY1 Z"],"dead":["D EH1 D"],"debased":["D AH0 B EY1 S T"],"debate":["D AH0 B EY1 T"],"decade":["D EH0 K EY1 D","D EH1 K EY0 D"],"decades":["D EH0 K EY1 D Z","D EH1 K EY0 D Z"],"decided":["D IH2 S AY1 D IH0 D"],"decision":["D IH0 S IH1 ZH AH0 N"],"decisions":["D IH0 S IH1 ZH AH0 N Z"],"decline":["D IH0 K L AY1 N"],"deep":["D IY1 P"],"defeated":["D IH0 F IY1 T AH0 D","D IH0 F IY1 T IH0 D"],"defeats":["D IH0 F IY1 T S"],"defect":["D IY1 F EH0 K T","D IH0 F EH1 K T"],"deferred":["D IH0 F ER1 D"],"degraded":["D IH0 G R EY1 D AH0 D","D IH0 G R EY1 D IH0 D"],"degrees":["D IH0 G R IY1 Z"],"deliberately":["D IH0 L IH1 B ER0 AH0 T L IY0","D IH0 L IH1 B R AH0 T L IY0"],"demands":["D IH0 M AE1 N D Z"],"dense":["D EH1 N S"],"depended":["D IH0 P EH1 N D AH0 D","D IH0 P EH1 N D IH0 D"],"depends":["D IH0 P EH1 N D Z"],"depleted":["D IH0 P L IY1 T IH0 D"],"descendants":["D IH0 S EH1 N D AH0 N T S","D IH0 S EH1 N IH0 N T S"],"describe":["D IH0 S K R AY1 B"],"desert":["D EH1 Z ER0 T","D IH0 Z ER1 T"],"deserts":["D EH1 Z ER0 T S","D IH0 Z ER1 T S"],"deserve":["D IH0 Z ER1 V"],"design":["D IH0 Z AY1 N"],"designed":["D IH0 Z AY1 N D"],"details":["D IH0 T EY1 L Z","D IY1 T EY0 L Z"],"determine":["D AH0 T ER1 M AH0 N","D IH0 T ER1 M AH0 N"],"develop":["D IH0 V EH1 L AH0 P"],"dictionary":["D IH1 K SH AH0 N EH2 R IY0"],"did":["D IH1 D","D IH0 D"],"differ":["D IH1 F ER0"],"differences":["D IH1 F ER0 AH0 N S IH0 Z","D IH1 F R AH0 N S AH0 Z"],"different":["D IH1 F ER0 AH0 N T","D IH1 F R AH0 N T"],"differently":["D IH1 F R AH0 N T L IY0","D IH1 F ER0 EH1 N T L IY0"],"difficult":["D IH1 F AH0 K AH0 L T"],"difficulty":["D IH1 F AH0 K AH0 L T IY0","D IH1 F IH0 K AH2 L T IY0"],"digital":["D IH1 JH AH0 T AH0 L","D IH1 JH IH0 T AH0 L"],"dilemma":["D IH0 L EH1 M AH0"],"dining":["D AY1 N IH0 NG"],"direction":["D ER0 EH1 K SH AH0 N","D IY0 R EH1 K SH IH0 N","D AY0 R EH1 K SH IH0 N","D IH0 R EH1 K SH IH0 N"],"directions":["D ER0 EH1 K SH AH0 N Z","D IY0 R EH1 K SH IH0 N Z","D AY0 R EH1 K SH IH0 N Z","D IH0 R EH1 K SH IH0 N Z"],"dirty":["D ER1 T IY0"],"disappeared":["D IH2 S AH0 P IH1 R D","D IH2 S AH0 P IY1 R D"],"discarded":["D IH0 S K AA1 R D IH0 D"],"discontents":["D IH2 S K AH0 N T EH1 N T S"],"discovery":["D IH0 S K AH1 V ER0 IY0","D IH0 S K AH1 V R IY0","D IH2 S K AH1 V R IY0"],"discussion":["D IH0 S K AH1 SH AH0 N"],"dishonest":["D IH0 S AA1 N AH0 S T"],"dismissed":["D IH0 S M IH1 S T"],"distance":["D IH1 S T AH0 N S"],"distances":["D IH1 S T AH0 N S AH0 Z","D IH1 S T AH0 N S IH0 Z"],"distinctions":["D IH0 S T IH1 NG K SH AH0 N Z"],"do":["D UW1"],"documented":["D AA1 K Y AH0 M EH2 N T AH0 D","D AA1 K Y AH0 M EH2 N AH0 D","D AA1 K Y UW0 M EH2 N T AH0 D","D AA1 K Y UW0 M EH2 N AH0 D"],"does":["D AH1 Z","D IH0 Z"],"door":["D AO1 R"],"down":["D AW1 N"],"dozens":["D AH1 Z AH0 N Z"],"draining":["D R EY1 N IH0 NG"],"dramatic":["D R AH0 M AE1 T IH0 K"],"drawn":["D R AO1 N"],"drift":["D R IH1 F T"],"drifting":["D R IH1 F T IH0 NG"],"drifts":["D R IH1 F T S"],"drive":["D R AY1 V"],"drivers":["D R AY1 V ER0 Z"],"dug":["D AH1 G"],"durability":["D ER0 AH0 B IH1 L IH0 T IY0"],"durable":["D UH1 R AH0 B AH0 L"],"during":["D UH1 R IH0 NG","D Y UH1 R IH0 NG","D ER1 IH0 NG"],"duty":["D UW1 T IY0","D Y UW1 T IY0"],"each":["IY1 CH"],"earlier":["ER1 L IY0 ER0"],"early":["ER1 L IY0"],"earth":["ER1 TH"],"easier":["IY1 Z IY0 ER0"],"easy":["IY1 Z IY0"],"echo":["EH1 K OW0"],"echoes":["EH1 K OW0 Z"],"ecologists":["IH0 K AA1 L AH0 JH IH0 S T S","IY0 K AA1 L AH0 JH IH0 S T S","IH0 K AA1 L AH0 JH IH0 S","IY0 K AA1 L AH0 JH IH0 S"],"ecosystems":["IY1 K OW0 S IH2 S T AH0 M Z"],"edge":["EH1 JH"],"effects":["IH0 F EH1 K T S","IY1 F EH0 K T S"],"efficiently":["IH0 F IH1 SH AH0 N T L IY0"],"effort":["EH1 F ER0 T"],"eggs":["EH1 G Z"],"eliminated":["IH0 L IH1 M AH0 N EY2 T IH0 D"],"elites":["IH0 L IY1 T S","EY0 L IY1 T S"],"else":["EH1 L S"],"else's":["EH1 L S IH0 Z"],"emergency":["IH0 M ER1 JH AH0 N S IY0","IY1 M ER0 JH AH0 N S IY0"],"emotion":["IH0 M OW1 SH AH0 N","IY1 M OW2 SH AH0 N"],"emperor":["EH1 M P ER0 ER0"],"empires":["EH1 M P AY0 ER0 Z"],"empty":["EH1 M P T IY0","EH1 M T IY0"],"encoding":["EH0 N K OW1 D IH0 NG"],"encouragement":["EH0 N K ER1 IH0 JH M AH0 N T"],"end":["EH1 N D"],"endangering":["EH0 N D EY1 N JH ER0 IH0 NG"],"ended":["EH1 N D AH0 D","EH1 N D IH0 D"],"endings":["EH1 N D IH0 NG Z"],"endured":["EH0 N D Y UH1 R D","IH0 N D UH1 R D"],"enemies":["EH1 N AH0 M IY0 Z"],"enemy":["EH1 N AH0 M IY0"],"enforce":["EH0 N F AO1 R S"],"enforces":["EH0 N F AO1 R S IH0 Z"],"engineering":["EH1 N JH AH0 N IH1 R IH0 NG"],"engineers":["EH1 N JH AH0 N IH1 R Z"],"enjoy":["EH2 N JH OY1","IH0 N JH OY1"],"enormous":["IH0 N AO1 R M AH0 S","IH0 N AO1 R M IH0 S","IY0 N AO1 R M AH0 S","IY0 N AO1 R M IH0 S"],"enough":["IH0 N AH1 F","IY0 N AH1 F"],"enter":["EH1 N T ER0","EH1 N ER0"],"entering":["EH1 N T ER0 IH0 NG","EH1 N ER0 IH0 NG"],"environment":["IH0 N V AY1 R AH0 N M AH0 N T"],"episodes":["EH1 P AH0 S OW2 D Z","EH1 P IH0 S OW2 D Z"],"equally":["IY1 K W AH0 L IY0"],"equipped":["IH0 K W IH1 P T"],"equivalent":["IH0 K W IH1 V AH0 L AH0 N T"],"erase":["IH0 R EY1 S","IY0 R EY1 S"],"erode":["IH0 R OW1 D","IY1 R OW0 D"],"error":["EH1 R ER0"],"errors":["EH1 R ER0 Z"],"erupts":["IY2 R AH1 P T S","IH2 R AH1 P T S"],"escalate":["EH1 S K AH0 L EY2 T"],"essentials":["EH0 S EH1 N SH AH0 L Z","IY0 S EH1 N SH AH0 L Z"],"estimates":["EH1 S T AH0 M AH0 T S","EH1 S T AH0 M EY2 T S"],"evasive":["IH0 V EY1 Z IH0 V","IY0 V EY1 Z IH0 V"],"even":["IY1 V IH0 N"],"evening":["IY1 V N IH0 NG"],"evenly":["IY1 V AH0 N L IY0"],"events":["IH0 V EH1 N T S","IY0 V EH1 N T S"],"every":["EH1 V ER0 IY0","EH1 V R IY0"],"everyone":["EH1 V R IY0 W AH2 N"],"everything":["EH1 V R IY0 TH IH2 NG"],"evidence":["EH1 V AH0 D AH0 N S"],"evolved":["IH0 V AA1 L V D","IY0 V AA1 L V D"],"exactly":["IH0 G Z AE1 K T L IY0"],"examines":["IH0 G Z AE1 M AH0 N Z"],"example":["IH0 G Z AE1 M P AH0 L"],"exceptional":["IH0 K S EH1 P SH AH0 N AH0 L"],"exchange":["IH0 K S CH EY1 N JH"],"exercise":["EH1 K S ER0 S AY2 Z"],"existing":["IH0 G Z IH1 S T IH0 NG"],"expand":["IH0 K S P AE1 N D"],"expectations":["EH2 K S P EH0 K T EY1 SH AH0 N Z"],"expedition":["EH2 K S P AH0 D IH1 SH AH0 N"],"expel":["IH0 K S P EH1 L"],"expensive":["IH0 K S P EH1 N S IH0 V"],"experience":["IH0 K S P IH1 R IY0 AH0 N S"],"experienced":["IH0 K S P IH1 R IY0 AH0 N S T"],"experts":["EH1 K S P ER0 T S"],"explain":["IH0 K S P L EY1 N"],"explaining":["IH0 K S P L EY1 N IH0 NG"],"explore":["IH0 K S P L AO1 R"],"explored":["IH0 K S P L AO1 R D"],"external":["IH0 K S T ER1 N AH0 L"],"extinguished":["IH0 K S T IH1 NG G W IH0 SH T"],"eyes":["AY1 Z"],"faced":["F EY1 S T"],"faces":["F EY1 S AH0 Z","F EY1 S IH0 Z"],"factories":["F AE1 K T ER0 IY0 Z"],"facts":["F AE1 K T S","F AE1 K S"],"failure":["F EY1 L Y ER0"],"fairness":["F EH1 R N AH0 S"],"fall":["F AO1 L","F AA1 L"],"familiarity":["F AH0 M IH2 L Y EH1 R AH0 T IY0"],"families":["F AE1 M AH0 L IY0 Z","F AE1 M L IY0 Z"],"far":["F AA1 R"],"farmers":["F AA1 R M ER0 Z"],"farmland":["F AA1 R M L AE2 N D"],"farms":["F AA1 R M Z"],"farther":["F AA1 R DH ER0"],"fascinated":["F AE1 S AH0 N EY2 T AH0 D","F AE1 S AH0 N EY2 T IH0 D"],"fast":["F AE1 S T"],"faster":["F AE1 S T ER0"],"favourite":["F EY1 V ER0 IH0 T"],"feed":["F IY1 D"],"feedback":["F IY1 D B AE2 K"],"feeding":["F IY1 D IH0 NG"],"feel":["F IY1 L"],"feeling":["F IY1 L IH0 NG"],"feels":["F IY1 L Z"],"feet":["F IY1 T"],"fell":["F EH1 L"],"felt":["F EH1 L T"],"few":["F Y UW1"],"fewer":["F Y UW1 ER0"],"fiction":["F IH1 K SH AH0 N"],"fidelity":["F AH0 D EH1 L AH0 T IY0","F AY2 D EH1 L AH0 T IY0"],"field":["F IY1 L D"],"fields":["F IY1 L D Z"],"fill":["F IH1 L"],"fills":["F IH1 L Z"],"filter":["F IH1 L T ER0"],"final":["F AY1 N AH0 L"],"finally":["F AY1 N AH0 L IY0"],"find":["F AY1 N D"],"findings":["F AY1 N D IH0 NG Z"],"fine":["F AY1 N","F IH1 N AH0"],"finished":["F IH1 N IH0 SH T"],"finishing":["F IH1 N IH0 SH IH0 NG"],"fire":["F AY1 ER0","F AY1 R"],"fires":["F AY1 ER0 Z","F AY1 R Z"],"first":["F ER1 S T"],"fiscal":["F IH1 S K AH0 L"],"fish":["F IH1 SH"],"fisheries":["F IH1 SH ER0 IY0 Z"],"fishing":["F IH1 SH IH0 NG"],"fit":["F IH1 T"],"fix":["F IH1 K S"],"fixed":["F IH1 K S T"],"fixing":["F IH1 K S IH0 NG"],"fleeing":["F L IY1 IH0 NG"],"fleet":["F L IY1 T"],"flights":["F L AY1 T S"],"float":["F L OW1 T"],"floating":["F L OW1 T IH0 NG"],"floats":["F L OW1 T S"],"flood":["F L AH1 D"],"floods":["F L AH1 D Z"],"floodwater":["F L AH1 D W AO2 T ER0"],"floor":["F L AO1 R"],"flow":["F L OW1"],"flower":["F L AW1 ER0"],"flowers":["F L AW1 ER0 Z"],"fluency":["F L UW1 AH0 N S IY0"],"follow":["F AA1 L OW0"],"following":["F AA1 L OW0 IH0 NG"],"food":["F UW1 D"],"footnote":["F UH1 T N OW2 T"],"for":["F AO1 R","F ER0","F R ER0"],"force":["F AO1 R S"],"forces":["F AO1 R S IH0 Z"],"forecast":["F AO1 R K AE2 S T"],"forest":["F AO1 R AH0 S T","F AO1 R IH0 S T"],"form":["F AO1 R M"],"found":["F AW1 N D"],"foundations":["F AW0 N D EY1 SH AH0 N Z"],"fragile":["F R AE1 JH AH0 L"],"fragmentation":["F R AE2 G M AH0 N T EY1 SH AH0 N"],"frame":["F R EY1 M"],"freely":["F R IY1 L IY0"],"freer":["F R IY1 ER0"],"freezes":["F R IY1 Z IH0 Z"],"frequently":["F R IY1 K W AH0 N T L IY0","F R IY1 K W EH0 N T L IY0"],"friend":["F R EH1 N D"],"friends":["F R EH1 N D Z","F R EH1 N Z"],"frogs":["F R AA1 G Z"],"from":["F R AH1 M"],"frontiers":["F R AH0 N T IH1 R Z"],"fruits":["F R UW1 T S"],"frustration":["F R AH0 S T R EY1 SH AH0 N"],"fuel":["F Y UW1 AH0 L","F Y UW1 L"],"full":["F UH1 L"],"function":["F AH1 NG K SH AH0 N"],"functioning":["F AH1 NG K SH AH0 N IH0 NG"],"fungi":["F AH1 N JH AY0"],"fur":["F ER1"],"future":["F Y UW1 CH ER0"],"gaining":["G EY1 N IH0 NG"],"gallery":["G AE1 L ER0 IY0"],"games":["G EY1 M Z"],"gather":["G AE1 DH ER0"],"gave":["G EY1 V"],"generating":["JH EH1 N ER0 EY2 T IH0 NG"],"generation":["JH EH2 N ER0 EY1 SH AH0 N"],"generations":["JH EH2 N ER0 EY1 SH AH0 N Z"],"gentle":["JH EH1 N T AH0 L","JH EH1 N AH0 L"],"gently":["JH EH1 N T L IY0"],"genuine":["JH EH1 N Y AH0 W AH0 N","JH EH1 N Y UW1 W AY2 N"],"geography":["JH IY0 AA1 G R AH0 F IY0"],"ghostly":["G OW1 S T L IY0"],"give":["G IH1 V"],"given":["G IH1 V AH0 N","G IH1 V IH0 N"],"glamorous":["G L AE1 M ER0 AH0 S"],"glass":["G L AE1 S"],"glassware":["G L AE1 S W EH2 R"],"glazes":["G L EY1 Z AH0 Z","G L EY1 Z IH0 Z"],"glow":["G L OW1"],"go":["G OW1"],"goal":["G OW1 L"],"going":["G OW1 IH0 NG","G OW1 IH0 N"],"good":["G UH1 D","G IH0 D"],"goods":["G UH1 D Z"],"govern":["G AH1 V ER0 N"],"governance":["G AH1 V ER0 N AH0 N S"],"governed":["G AH1 V ER0 N D"],"governing":["G AH1 V ER0 N IH0 NG"],"government":["G AH1 V ER0 M AH0 N T","G AH1 V ER0 N M AH0 N T"],"governments":["G AH1 V ER0 M AH0 N T S","G AH1 V ER0 N M AH0 N T S"],"gradual":["G R AE1 JH UW0 AH0 L"],"grain":["G R EY1 N"],"grammar":["G R AE1 M ER0"],"grammatical":["G R AH0 M AE1 T AH0 K AH0 L","G R AH0 M AE1 T IH0 K AH0 L"],"grass":["G R AE1 S"],"grasslands":["G R AE1 S L AE2 N D Z"],"gratitude":["G R AE1 T AH0 T UW2 D"],"gravel":["G R AE1 V AH0 L"],"gravity":["G R AE1 V AH0 T IY0","G R AE1 V IH0 T IY0"],"grazing":["G R EY1 Z IH0 NG"],"great":["G R EY1 T"],"greater":["G R EY1 T ER0"],"greed":["G R IY1 D"],"green":["G R IY1 N"],"grew":["G R UW1"],"grey":["G R EY1"],"ground":["G R AW1 N D"],"grounds":["G R AW1 N D Z","G R AW1 N Z"],"group":["G R UW1 P"],"grow":["G R OW1"],"growing":["G R OW1 IH0 NG"],"grown":["G R OW1 N"],"guided":["G AY1 D AH0 D","G AY1 D IH0 D"],"guides":["G AY1 D Z"],"guilty":["G IH1 L T IY0"],"habitat":["HH AE1 B AH0 T AE2 T"],"habits":["HH AE1 B AH0 T S"],"had":["HH AE1 D"],"hand":["HH AE1 N D"],"handful":["HH AE1 N D F UH2 L"],"handle":["HH AE1 N D AH0 L"],"hands":["HH AE1 N D Z","HH AE1 N Z"],"happen":["HH AE1 P AH0 N"],"happy":["HH AE1 P IY0"],"hard":["HH AA1 R D"],"hardens":["HH AA1 R D AH0 N Z"],"harder":["HH AA1 R D ER0"],"harm":["HH AA1 R M"],"harvested":["HH AA1 R V AH0 S T IH0 D"],"has":["HH AE1 Z","HH AH0 Z"],"have":["HH AE1 V"],"he":["HH IY1"],"heal":["HH IY1 L"],"healthier":["HH EH1 L TH IY0 ER0"],"healthy":["HH EH1 L TH IY0"],"hear":["HH IY1 R"],"heard":["HH ER1 D"],"heart":["HH AA1 R T"],"heat":["HH IY1 T"],"heavy":["HH EH1 V IY0"],"helicopters":["HH EH1 L IH0 K AA2 P T ER0 Z"],"hell":["HH EH1 L"],"help":["HH EH1 L P"],"helped":["HH EH1 L P T"],"helps":["HH EH1 L P S"],"her":["HH ER1","HH ER0"],"heroes":["HH IH1 R OW0 Z","HH IY1 R OW0 Z"],"hide":["HH AY1 D"],"high":["HH AY1"],"highway":["HH AY1 W EY2"],"highways":["HH AY1 W EY2 Z"],"hints":["HH IH1 N T S"],"historical":["HH IH0 S T AO1 R IH0 K AH0 L"],"history":["HH IH1 S T ER0 IY0","HH IH1 S T R IY0"],"hitch":["HH IH1 CH"],"hold":["HH OW1 L D"],"holds":["HH OW1 L D Z"],"holiday":["HH AA1 L AH0 D EY2","HH AA1 L IH0 D EY2"],"home":["HH OW1 M"],"homes":["HH OW1 M Z"],"honest":["AA1 N AH0 S T"],"honesty":["AA1 N AH0 S T IY0"],"honey":["HH AH1 N IY0"],"hook":["HH UH1 K"],"hop":["HH AA1 P"],"hoping":["HH OW1 P IH0 NG"],"hot":["HH AA1 T"],"hotter":["HH AA1 T ER0"],"hour":["AW1 ER0","AW1 R"],"housing":["HH AW1 Z IH0 NG"],"how":["HH AW1"],"however":["HH AW2 EH1 V ER0"],"human":["HH Y UW1 M AH0 N","Y UW1 M AH0 N"],"humans":["HH Y UW1 M AH0 N Z","Y UW1 M AH0 N Z"],"humble":["HH AH1 M B AH0 L"],"humility":["HH Y UW0 M IH1 L IH0 T IY0"],"humour":["HH Y UW1 M ER0"],"hundred":["HH AH1 N D R AH0 D","HH AH1 N D R IH0 D","HH AH1 N ER0 D","HH AH1 N D ER0 D"],"hundreds":["HH AH1 N D R AH0 D Z","HH AH1 N D ER0 D Z","HH AH1 N ER0 D Z"],"ideas":["AY0 D IY1 AH0 Z"],"identifies":["AY0 D EH1 N T AH0 F AY2 Z"],"idioms":["IH1 D IY0 AH0 M Z"],"if":["IH1 F","IH0 F"],"ignore":["IH2 G N AO1 R"],"ignored":["IH2 G N AO1 R D"],"imagination":["IH2 M AE2 JH AH0 N EY1 SH AH0 N"],"imitate":["IH1 M AH0 T EY2 T"],"implies":["IH2 M P L AY1 Z"],"important":["IH2 M P AO1 R T AH0 N T"],"imposed":["IH2 M P OW1 Z D"],"impossible":["IH2 M P AA1 S AH0 B AH0 L"],"impressively":["IH2 M P R EH1 S IH0 V L IY0"],"imprisoned":["IH2 M P R IH1 Z AH0 N D"],"improve":["IH2 M P R UW1 V"],"improves":["IH2 M P R UW1 V Z"],"in":["IH0 N","IH1 N"],"incubation":["IH2 NG K Y UW0 B EY1 SH AH0 N"],"independence":["IH2 N D IH0 P EH1 N D AH0 N S"],"inevitable":["IH2 N EH1 V AH0 T AH0 B AH0 L"],"inevitably":["IH2 N EH1 V AH0 T AH0 B L IY0"],"inexpensive":["IH2 N IH0 K S P EH1 N S IH0 V"],"influence":["IH1 N F L UW0 AH0 N S"],"infrastructure":["IH2 N F R AH0 S T R AH1 K CH ER0"],"ingenuity":["IH2 N JH AH0 N UW1 AH0 T IY2"],"inherit":["IH2 N HH EH1 R AH0 T"],"inland":["IH1 N L AE2 N D"],"innkeepers":["IH1 N K IY2 P ER0 Z"],"innocently":["IH1 N AH0 S AH0 N T L IY0"],"innovation":["IH2 N AH0 V EY1 SH AH0 N","IH2 N OW0 V EY1 SH AH0 N"],"inns":["IH1 N Z"],"insects":["IH1 N S EH2 K T S"],"inside":["IH2 N S AY1 D","IH1 N S AY2 D"],"insight":["IH1 N S AY2 T"],"inspection":["IH2 N S P EH1 K SH AH0 N"],"instant":["IH1 N S T AH0 N T"],"instead":["IH2 N S T EH1 D"],"institutions":["IH2 N S T IH0 T UW1 SH AH0 N Z"],"instrument":["IH1 N S T R AH0 M AH0 N T"],"instruments":["IH1 N S T R AH0 M AH0 N T S"],"intended":["IH2 N T EH1 N D IH0 D","IH0 N T EH1 N D IH0 D"],"interior":["IH2 N T IH1 R IY0 ER0"],"internet":["IH1 N T ER0 N EH2 T"],"interpretive":["IH2 N T ER1 P R AH0 T IH0 V"],"intervention":["IH2 N T ER0 V EH1 N SH AH0 N"],"into":["IH1 N T UW0","IH0 N T UW1","IH0 N T AH0"],"invaders":["IH2 N V EY1 D ER0 Z"],"invented":["IH2 N V EH1 N T AH0 D","IH2 N V EH1 N T IH0 D"],"inventions":["IH2 N V EH1 N SH AH0 N Z"],"invest":["IH2 N V EH1 S T"],"invisible":["IH2 N V IH1 Z AH0 B AH0 L"],"invitation":["IH2 N V IH0 T EY1 SH AH0 N"],"irrigation":["IH2 R AH0 G EY1 SH AH0 N"],"is":["IH1 Z","IH0 Z"],"island":["AY1 L AH0 N D"],"islands":["AY1 L AH0 N D Z"],"it":["IH1 T","IH0 T"],"its":["IH1 T S","IH0 T S"],"itself":["IH2 T S EH1 L F"],"jelly":["JH EH1 L IY0"],"join":["JH OY1 N"],"jokes":["JH OW1 K S"],"journey":["JH ER1 N IY0"],"journeys":["JH ER1 N IY0 Z"],"judgement":["JH AH1 JH M AH0 N T"],"jump":["JH AH1 M P"],"jumps":["JH AH1 M P S"],"jus":["JH UW1","JH AH1 S"],"just":["JH AH1 S T","JH IH0 S T"],"keep":["K IY1 P"],"keeping":["K IY1 P IH0 NG"],"keeps":["K IY1 P S"],"key":["K IY1"],"kilometre":["K IH2 L AO1 M AH2 T ER0","K IH2 L AH0 M IY1 T ER0"],"know":["N OW1"],"knowledge":["N AA1 L AH0 JH","N AA1 L IH0 JH"],"knows":["N OW1 Z"],"laboratory":["L AE1 B R AH0 T AO2 R IY0"],"land":["L AE1 N D"],"lands":["L AE1 N D Z"],"landscape":["L AE1 N D S K EY2 P","L AE1 N S K EY2 P"],"landscapes":["L AE1 N D S K EY2 P S","L AE1 N S K EY2 P S"],"lanes":["L EY1 N Z"],"language":["L AE1 NG G W AH0 JH","L AE1 NG G W IH0 JH"],"languages":["L AE1 NG G W AH0 JH AH0 Z","L AE1 NG G W IH0 JH IH0 Z"],"large":["L AA1 R JH"],"largely":["L AA1 R JH L IY0"],"larger":["L AA1 R JH ER0"],"largest":["L AA1 R JH AH0 S T"],"later":["L EY1 T ER0"],"lava":["L AA1 V AH0"],"law":["L AO1","L AA1"],"layered":["L EY1 ER0 D"],"layers":["L EY1 ER0 Z"],"lazy":["L EY1 Z IY0"],"learn":["L ER1 N"],"learned":["L ER1 N D","L ER1 N IH0 D"],"learning":["L ER1 N IH0 NG"],"learns":["L ER1 N Z"],"least":["L IY1 S T"],"leave":["L IY1 V"],"leaves":["L IY1 V Z"],"leaving":["L IY1 V IH0 NG"],"left":["L EH1 F T"],"legacy":["L EH1 G AH0 S IY0"],"legend":["L EH1 JH AH0 N D"],"legitimate":["L AH0 JH IH1 T AH0 M AH0 T"],"legs":["L EH1 G Z"],"less":["L EH1 S"],"lesson":["L EH1 S AH0 N"],"lessons":["L EH1 S AH0 N Z"],"let":["L EH1 T"],"letters":["L EH1 T ER0 Z"],"levies":["L EH1 V IY0 Z"],"library":["L AY1 B R EH0 R IY2"],"lies":["L AY1 Z"],"life":["L AY1 F"],"lifeless":["L AY1 F L AH0 S"],"light":["L AY1 T"],"lights":["L AY1 T S"],"like":["L AY1 K"],"likely":["L AY1 K L IY0"],"limits":["L IH1 M AH0 T S","L IH1 M IH0 T S"],"lined":["L AY1 N D"],"lines":["L AY1 N Z"],"linguists":["L IH1 NG G W IH0 S T S"],"linked":["L IH1 NG K T"],"links":["L IH1 NG K S"],"listening":["L IH1 S AH0 N IH0 NG","L IH1 S N IH0 NG"],"lit":["L IH1 T"],"literally":["L IH1 T ER0 AH0 L IY0","L IH1 T R AH0 L IY0"],"little":["L IH1 T AH0 L"],"live":["L AY1 V","L IH1 V"],"lived":["L IH1 V D","L AY1 V D"],"living":["L IH1 V IH0 NG"],"load":["L OW1 D"],"local":["L OW1 K AH0 L"],"lock":["L AA1 K"],"locking":["L AA1 K IH0 NG"],"long":["L AO1 NG"],"longer":["L AO1 NG G ER0"],"look":["L UH1 K"],"looked":["L UH1 K T"],"looks":["L UH1 K S"],"lose":["L UW1 Z"],"losing":["L UW1 Z IH0 NG"],"losses":["L AO1 S AH0 Z","L AO1 S IH0 Z"],"lost":["L AO1 S T"],"love":["L AH1 V"],"low":["L OW1"],"loyalty":["L OY1 AH0 L T IY0"],"machine":["M AH0 SH IY1 N"],"machinery":["M AH0 SH IY1 N ER0 IY0","M AH0 SH IY1 N R IY0"],"made":["M EY1 D"],"magic":["M AE1 JH IH0 K"],"magnificent":["M AE0 G N IH1 F AH0 S AH0 N T","M AE0 G N IH1 F IH0 S AH0 N T"],"maintain":["M EY0 N T EY1 N"],"maintained":["M EY0 N T EY1 N D"],"maintaining":["M EY0 N T EY1 N IH0 NG"],"maintenance":["M EY1 N T AH0 N AH0 N S","M EY1 N T N AH0 N S"],"make":["M EY1 K"],"makes":["M EY1 K S"],"making":["M EY1 K IH0 NG"],"managers":["M AE1 N AH0 JH ER0 Z","M AE1 N IH0 JH ER0 Z"],"mangrove":["M AE1 N G R OW2 V","M AE1 NG G R OW2 V"],"many":["M EH1 N IY0"],"map":["M AE1 P"],"maps":["M AE1 P S"],"marine":["M ER0 IY1 N"],"matches":["M AE1 CH AH0 Z","M AE1 CH IH0 Z"],"material":["M AH0 T IH1 R IY0 AH0 L"],"materials":["M AH0 T IH1 R IY0 AH0 L Z"],"matter":["M AE1 T ER0"],"matters":["M AE1 T ER0 Z"],"mature":["M AH0 CH UH1 R","M AH0 T Y UH1 R"],"may":["M EY1"],"mayor":["M EY1 ER0"],"meal":["M IY1 L"],"mean":["M IY1 N"],"meaning":["M IY1 N IH0 NG"],"means":["M IY1 N Z"],"measurement":["M EH1 ZH ER0 M AH0 N T"],"measuring":["M EH1 ZH ER0 IH0 NG"],"medicine":["M EH1 D AH0 S AH0 N"],"meet":["M IY1 T"],"melody":["M EH1 L AH0 D IY0"],"memory":["M EH1 M ER0 IY0"],"merchants":["M ER1 CH AH0 N T S"],"merely":["M IH1 R L IY0"],"message":["M EH1 S AH0 JH","M EH1 S IH0 JH"],"metalwork":["M EH1 T AH0 L W ER2 K"],"metres":["M IY1 T ER0 Z"],"milestones":["M AY1 L S T OW2 N Z"],"military":["M IH1 L AH0 T EH2 R IY0","M IH1 L IH0 T EH2 R IY0"],"milk":["M IH1 L K"],"millions":["M IH1 L Y AH0 N Z"],"mind":["M AY1 N D"],"minds":["M AY1 N D Z"],"mining":["M AY1 N IH0 NG"],"minute":["M IH1 N AH0 T","M AY0 N UW1 T","M AY0 N Y UW1 T"],"mishandles":["M IH0 S HH AE1 N D AH0 L Z"],"miss":["M IH1 S"],"missing":["M IH1 S IH0 NG"],"mistake":["M IH0 S T EY1 K"],"mistakes":["M IH0 S T EY1 K S"],"models":["M AA1 D AH0 L Z"],"modern":["M AA1 D ER0 N"],"moment":["M OW1 M AH0 N T"],"monitoring":["M AA1 N AH0 T ER0 IH0 NG"],"month":["M AH1 N TH"],"months":["M AH1 N TH S"],"monuments":["M AA1 N Y AH0 M AH0 N T S","M AA1 N Y UW0 M AH0 N T S"],"mood":["M UW1 D"],"moon":["M UW1 N"],"moral":["M AO1 R AH0 L"],"more":["M AO1 R"],"mortgages":["M AO1 R G AH0 JH AH0 Z","M AO1 R G IH0 JH IH0 Z"],"most":["M OW1 S T","M OW1 S"],"mostly":["M OW1 S T L IY0","M OW1 S L IY0"],"motivation":["M OW2 T AH0 V EY1 SH AH0 N"],"mountain":["M AW1 N T AH0 N"],"mountains":["M AW1 N T AH0 N Z"],"mouse":["M AW1 S"],"mouth":["M AW1 TH"],"mouths":["M AW1 DH Z"],"movable":["M UW1 V AH0 B AH0 L"],"move":["M UW1 V"],"moved":["M UW1 V D"],"movement":["M UW1 V M AH0 N T"],"moves":["M UW1 V Z"],"moving":["M UW1 V IH0 NG"],"much":["M AH1 CH"],"mud":["M AH1 D"],"muddy":["M AH1 D IY0"],"multiplied":["M AH1 L T AH0 P L AY2 D"],"multiplies":["M AH1 L T AH0 P L AY2 Z"],"museum":["M Y UW0 Z IY1 AH0 M","M Y UW1 Z IY0 AH0 M"],"music":["M Y UW1 Z IH0 K"],"musical":["M Y UW1 Z IH0 K AH0 L"],"must":["M AH1 S T"],"narratives":["N AE1 R AH0 T IH0 V Z","N EH1 R AH0 T IH0 V Z"],"narrow":["N EH1 R OW0","N AE1 R OW0"],"national":["N AE1 SH AH0 N AH0 L","N AE1 SH N AH0 L"],"naturally":["N AE1 CH ER0 AH0 L IY0","N AE1 CH R AH0 L IY0"],"nature":["N EY1 CH ER0"],"near":["N IH1 R"],"necessary":["N EH1 S AH0 S EH2 R IY0"],"neck":["N EH1 K"],"nectar":["N EH1 K T ER0"],"need":["N IY1 D"],"needed":["N IY1 D AH0 D","N IY1 D IH0 D"],"needs":["N IY1 D Z"],"negotiated":["N AH0 G OW1 SH IY0 EY2 T AH0 D","N IH0 G OW1 SH IY0 EY2 T IH0 D"],"negotiation":["N IH0 G OW2 SH IY0 EY1 SH AH0 N"],"neighbourhood":["N EY1 B ER0 HH UH2 D"],"neighbours":["N EY1 B ER0 Z"],"neither":["N IY1 DH ER0","N AY1 DH ER0"],"network":["N EH1 T W ER2 K"],"network's":["N EH1 T W ER2 K S"],"never":["N EH1 V ER0"],"nevertheless":["N EH2 V ER0 DH AH0 L EH1 S"],"new":["N UW1","N Y UW1"],"next":["N EH1 K S T","N EH1 K S"],"night":["N AY1 T"],"no":["N OW1"],"nobody":["N OW1 B AA2 D IY2","N OW1 B AH0 D IY0"],"none":["N AH1 N"],"nor":["N AO1 R"],"nostalgia":["N AO0 S T AE1 L JH AH0"],"not":["N AA1 T"],"nothing":["N AH1 TH IH0 NG"],"notice":["N OW1 T AH0 S","N OW1 T IH0 S"],"notices":["N OW1 T AH0 S AH0 Z","N OW1 T IH0 S IH0 Z"],"novel":["N AA1 V AH0 L"],"now":["N AW1"],"nuance":["N UW1 AA0 N S"],"nudge":["N AH1 JH"],"nursery":["N ER1 S ER0 IY0"],"nutrients":["N UW1 T R IY0 AH0 N T S"],"obedience":["OW0 B IY1 D IY0 AH0 N S"],"object":["AA1 B JH EH0 K T","AH0 B JH EH1 K T"],"objections":["AH0 B JH EH1 K SH AH0 N Z"],"obstacle":["AA1 B S T AH0 K AH0 L"],"occasionally":["AH0 K EY1 ZH AH0 N AH0 L IY0","AH0 K EY1 ZH N AH0 L IY0","AH0 K EY1 ZH AH0 N L IY0"],"occupy":["AA1 K Y AH0 P AY2"],"ocean":["OW1 SH AH0 N"],"oceans":["OW1 SH AH0 N Z"],"of":["AH1 V"],"off":["AO1 F"],"offers":["AO1 F ER0 Z"],"offices":["AO1 F AH0 S AH0 Z","AO1 F AH0 S IH0 Z"],"officials":["AH0 F IH1 SH AH0 L Z"],"often":["AO1 F AH0 N","AO1 F T AH0 N"],"old":["OW1 L D"],"older":["OW1 L D ER0"],"oldest":["OW1 L D AH0 S T"],"on":["AA1 N","AO1 N"],"once":["W AH1 N S"],"one":["W AH1 N"],"only":["OW1 N L IY0"],"onto":["AA1 N T UW0","AO1 N T UW0"],"open":["OW1 P AH0 N"],"opens":["OW1 P AH0 N Z"],"opportunity":["AA2 P ER0 T UW1 N AH0 T IY0"],"opposite":["AA1 P AH0 Z AH0 T","AA1 P Z AH0 T"],"option":["AA1 P SH AH0 N","AO1 P SH AH0 N"],"or":["AO1 R","ER0"],"ordered":["AO1 R D ER0 D"],"ordinary":["AO1 R D AH0 N EH2 R IY0"],"organisation":["AO2 R G AH0 N IH0 Z EY1 SH AH0 N"],"orientation":["AO2 R IY0 EH0 N T EY1 SH AH0 N"],"original":["ER0 IH1 JH AH0 N AH0 L"],"other":["AH1 DH ER0"],"others":["AH1 DH ER0 Z"],"our":["AW1 ER0","AW1 R","AA1 R"],"out":["AW1 T"],"outcomes":["AW1 T K AH2 M Z"],"outlast":["AW1 T L AE2 S T","AW0 T L AE1 S T"],"outside":["AW1 T S AY1 D"],"over":["OW1 V ER0"],"overland":["OW1 V ER0 L AE2 N D","OW1 V ER0 L AH0 N D"],"overuse":["OW2 V ER0 Y UW1 Z"],"own":["OW1 N"],"owns":["OW1 N Z"],"pace":["P EY1 S"],"pacing":["P EY1 S IH0 NG"],"page":["P EY1 JH"],"paint":["P EY1 N T"],"painting":["P EY1 N T IH0 NG"],"panels":["P AE1 N AH0 L Z"],"panic":["P AE1 N IH0 K"],"paper":["P EY1 P ER0"],"parent":["P EH1 R AH0 N T"],"park":["P AA1 R K"],"parks":["P AA1 R K S"],"part":["P AA1 R T"],"participate":["P AA0 R T IH1 S AH0 P EY2 T"],"particular":["P ER0 T IH1 K Y AH0 L ER0","P AA2 T IH1 K Y AH0 L ER0"],"partner":["P AA1 R T N ER0"],"parts":["P AA1 R T S"],"pass":["P AE1 S"],"passengers":["P AE1 S AH0 N JH ER0 Z"],"passes":["P AE1 S AH0 Z","P AE1 S IH0 Z"],"past":["P AE1 S T"],"paths":["P AE1 DH Z","P AE1 TH S"],"patience":["P EY1 SH AH0 N S"],"pauses":["P AO1 Z AH0 Z","P AO1 Z IH0 Z"],"pavements":["P EY1 V M AH0 N T S"],"pay":["P EY1"],"pencil":["P EH1 N S AH0 L"],"people":["P IY1 P AH0 L"],"people's":["P IY1 P AH0 L Z"],"peoples":["P IY1 P AH0 L Z"],"percent":["P ER0 S EH1 N T"],"perform":["P ER0 F AO1 R M"],"perhaps":["P ER0 HH AE1 P S"],"permanently":["P ER1 M AH0 N AH0 N T L IY0"],"persist":["P ER0 S IH1 S T"],"person":["P ER1 S AH0 N"],"persuasive":["P ER0 S W EY1 S IH0 V"],"phone":["F OW1 N"],"photograph":["F OW1 T AH0 G R AE2 F"],"photographs":["F OW1 T AH0 G R AE2 F S"],"phrase":["F R EY1 Z"],"phrases":["F R EY1 Z AH0 Z","F R EY1 Z IH0 Z"],"picnic":["P IH1 K N IH2 K"],"pictures":["P IH1 K CH ER0 Z"],"pigments":["P IH1 G M AH0 N T S"],"pine":["P AY1 N"],"place":["P L EY1 S"],"places":["P L EY1 S AH0 Z","P L EY1 S IH0 Z"],"plain":["P L EY1 N"],"plan":["P L AE1 N"],"planes":["P L EY1 N Z"],"planet":["P L AE1 N AH0 T"],"planetary":["P L AE1 N AH0 T EH2 R IY0"],"planning":["P L AE1 N IH0 NG"],"plant":["P L AE1 N T"],"planted":["P L AE1 N T IH0 D"],"planting":["P L AE1 N T IH0 NG"],"plants":["P L AE1 N T S"],"plastic":["P L AE1 S T IH0 K"],"platforms":["P L AE1 T F AO2 R M Z"],"play":["P L EY1"],"played":["P L EY1 D"],"players":["P L EY1 ER0 Z"],"pleasant":["P L EH1 Z AH0 N T"],"please":["P L IY1 Z"],"plugs":["P L AH1 G Z"],"poem":["P OW1 AH0 M"],"point":["P OY1 N T"],"policy":["P AA1 L AH0 S IY0"],"political":["P AH0 L IH1 T AH0 K AH0 L","P AH0 L IH1 T IH0 K AH0 L"],"politics":["P AA1 L AH0 T IH2 K S"],"pollen":["P AA1 L AH0 N"],"pollutants":["P AH0 L UW1 T AH0 N T S"],"pollution":["P AH0 L UW1 SH AH0 N"],"pond":["P AA1 N D"],"pool":["P UW1 L"],"poorer":["P UW1 R ER0"],"popular":["P AA1 P Y AH0 L ER0"],"portrait":["P AO1 R T R AH0 T"],"pose":["P OW1 Z"],"possible":["P AA1 S AH0 B AH0 L"],"pottery":["P AA1 T ER0 IY0"],"poured":["P AO1 R D"],"power":["P AW1 ER0"],"powerful":["P AW1 ER0 F AH0 L"],"practice":["P R AE1 K T AH0 S","P R AE1 K T IH0 S"],"practise":["P R AE1 K T IH0 S"],"practised":["P R AE1 K T IH0 S T"],"praise":["P R EY1 Z"],"precise":["P R IH0 S AY1 S","P R IY0 S AY1 S"],"precisely":["P R IH0 S AY1 S L IY0","P R IY0 S AY1 S L IY0"],"predators":["P R EH1 D AH0 T ER0 Z"],"prefers":["P R AH0 F ER1 Z","P R IH0 F ER1 Z","P R IY0 F ER1 Z"],"preparing":["P R IY0 P EH1 R IH0 NG","P ER0 P EH1 R IH0 NG"],"preserve":["P R AH0 Z ER1 V","P R IH0 Z ER1 V","P R IY0 Z ER1 V"],"pressed":["P R EH1 S T"],"pressure":["P R EH1 SH ER0"],"prevent":["P R IH0 V EH1 N T","P R IY0 V EH1 N T"],"previous":["P R IY1 V IY0 AH0 S"],"prey":["P R EY1"],"price":["P R AY1 S"],"prices":["P R AY1 S AH0 Z","P R AY1 S IH0 Z"],"principle":["P R IH1 N S AH0 P AH0 L"],"printers":["P R IH1 N T ER0 Z","P R IH1 N ER0 Z"],"printing":["P R IH1 N T IH0 NG","P R IH1 N IH0 NG"],"priorities":["P R AY0 AO1 R AH0 T IY0 Z"],"privatisation":["P R AY1 V AH0 T AH0 Z EY1 SH AH0 N"],"probably":["P R AA1 B AH0 B L IY2","P R AA1 B L IY0"],"problem":["P R AA1 B L AH0 M"],"problems":["P R AA1 B L AH0 M Z"],"procedure":["P R AH0 S IY1 JH ER0","P R OW0 S IY1 JH ER0"],"process":["P R AA1 S EH2 S","P R AO1 S EH2 S"],"produce":["P R AH0 D UW1 S","P R OW1 D UW0 S"],"produces":["P R AH0 D UW1 S AH0 Z","P R AH0 D UW1 S IH0 Z"],"production":["P R AH0 D AH1 K SH AH0 N","P R OW0 D AH1 K SH AH0 N","P ER0 D AH1 K SH AH0 N"],"products":["P R AA1 D AH0 K T S","P R AA1 D AH0 K S"],"profitable":["P R AA1 F AH0 T AH0 B AH0 L"],"profited":["P R AA1 F AH0 T AH0 D"],"progressively":["P R AA0 G R EH1 S IH0 V L IY0"],"projects":["P R AA1 JH EH0 K T S","P R AH0 JH EH1 K T S","P R AA1 JH EH0 K S","P R AH0 JH EH1 K S"],"promise":["P R AA1 M AH0 S"],"promised":["P R AA1 M AH0 S T"],"promises":["P R AA1 M AH0 S AH0 Z"],"promising":["P R AA1 M AH0 S IH0 NG"],"proof":["P R UW1 F"],"propaganda":["P R AA2 P AH0 G AE1 N D AH0"],"properly":["P R AA1 P ER0 L IY0"],"proposes":["P R AH0 P OW1 Z IH0 Z"],"protect":["P R AH0 T EH1 K T"],"protected":["P R AH0 T EH1 K T IH0 D"],"protecting":["P R AH0 T EH1 K T IH0 NG"],"protocols":["P R OW1 T AH0 K AO2 L Z"],"proud":["P R AW1 D"],"proves":["P R UW1 V Z"],"provide":["P R AH0 V AY1 D"],"provided":["P R AH0 V AY1 D IH0 D"],"provinces":["P R AA1 V AH0 N S AH0 Z"],"psychologists":["S AY0 K AA1 L AH0 JH AH0 S T S"],"public":["P AH1 B L IH0 K"],"pull":["P UH1 L"],"pulled":["P UH1 L D"],"purpose":["P ER1 P AH0 S"],"push":["P UH1 SH"],"pushes":["P UH1 SH AH0 Z","P UH1 SH IH0 Z"],"quality":["K W AA1 L AH0 T IY0"],"quarter":["K W AO1 R T ER0"],"question":["K W EH1 S CH AH0 N","K W EH1 SH AH0 N"],"questions":["K W EH1 S CH AH0 N Z"],"queue":["K Y UW1"],"quickly":["K W IH1 K L IY0"],"quiet":["K W AY1 AH0 T"],"quietly":["K W AY1 AH0 T L IY0"],"quite":["K W AY1 T"],"rack":["R AE1 K"],"railway":["R EY1 L W EY2"],"rain":["R EY1 N"],"rainwater":["R EY1 N W AO2 T ER0"],"rainy":["R EY1 N IY0"],"raise":["R EY1 Z"],"raised":["R EY1 Z D"],"ran":["R AE1 N"],"rare":["R EH1 R"],"rarely":["R EH1 R L IY0"],"rates":["R EY1 T S"],"rather":["R AE1 DH ER0","R AH1 DH ER0"],"rays":["R EY1 Z"],"reaches":["R IY1 CH AH0 Z","R IY1 CH IH0 Z"],"read":["R EH1 D","R IY1 D"],"reader":["R IY1 D ER0"],"readers":["R IY1 D ER0 Z"],"reading":["R IY1 D IH0 NG","R EH1 D IH0 NG"],"ready":["R EH1 D IY0"],"real":["R IY1 L"],"reality":["R IY2 AE1 L AH0 T IY2"],"really":["R IH1 L IY0","R IY1 L IY0"],"reappear":["R IY2 AH0 P IH1 R"],"reason":["R IY1 Z AH0 N"],"rebounds":["R IY1 B AW2 N D Z"],"recent":["R IY1 S AH0 N T"],"reckoning":["R EH1 K AH0 N IH0 NG","R EH1 K N IH0 NG"],"recognise":["R EH1 K AH0 G N AY2 Z"],"recognition":["R EH2 K AH0 G N IH1 SH AH0 N","R EH2 K IH0 G N IH1 SH AH0 N"],"recommend":["R EH2 K AH0 M EH1 N D"],"record":["R AH0 K AO1 R D","R EH1 K ER0 D","R IH0 K AO1 R D"],"recorded":["R AH0 K AO1 R D IH0 D","R IH0 K AO1 R D IH0 D"],"recording":["R AH0 K AO1 R D IH0 NG","R IH0 K AO1 R D IH0 NG"],"records":["R AH0 K AO1 R D Z","R EH1 K ER0 D Z","R IH0 K AO1 R D Z"],"recover":["R IH0 K AH1 V ER0"],"recovery":["R IH0 K AH1 V R IY0","R IH0 K AH1 V ER0 IY0"],"recurring":["R IH0 K ER1 IH0 NG","R IY0 K ER1 IH0 NG"],"reducing":["R AH0 D UW1 S IH0 NG","R IH0 D UW1 S IH0 NG","R IY0 D UW1 S IH0 NG"],"reefs":["R IY1 F S"],"reflect":["R IH0 F L EH1 K T"],"reforms":["R AH0 F AO1 R M Z","R IH0 F AO1 R M Z"],"regions":["R IY1 JH AH0 N Z"],"register":["R EH1 JH IH0 S T ER0"],"regular":["R EH1 G Y AH0 L ER0","R EY1 G Y AH0 L ER0"],"regularly":["R EH1 G Y AH0 L ER0 L IY0"],"rehearsal":["R IH0 HH ER1 S AH0 L","R IY0 HH ER1 S AH0 L"],"reintroducing":["R IY2 IH0 N T R AH0 D UW1 S IH0 NG"],"reinvent":["R IY2 IH0 N V EH1 N T"],"releasing":["R IY0 L IY1 S IH0 NG"],"religions":["R IY0 L IH1 JH AH0 N Z"],"rely":["R IH0 L AY1","R IY0 L AY1"],"relying":["R IY0 L AY1 IH0 NG"],"remain":["R IH0 M EY1 N","R IY0 M EY1 N"],"remained":["R IH0 M EY1 N D","R IY0 M EY1 N D"],"remains":["R IH0 M EY1 N Z","R IY0 M EY1 N Z"],"remarkable":["R IH0 M AA1 R K AH0 B AH0 L","R IY0 M AA1 R K AH0 B AH0 L"],"remedy":["R EH1 M AH0 D IY0"],"remember":["R IH0 M EH1 M B ER0","R IY0 M EH1 M B ER0"],"remembers":["R IH0 M EH1 M B ER0 Z","R IY0 M EH1 M B ER0 Z"],"remembrance":["R IY0 M EH1 M B R AH0 N S"],"reminder":["R IY0 M AY1 N D ER0"],"reminds":["R IY0 M AY1 N D Z"],"removable":["R IH0 M UW1 V AH0 B AH0 L"],"removing":["R IY0 M UW1 V IH0 NG"],"rendered":["R EH1 N D ER0 D"],"rendering":["R EH1 N D ER0 IH0 NG"],"renew":["R IH0 N UW1"],"repainted":["R IY0 P EY1 N T IH0 D"],"repair":["R IH0 P EH1 R"],"repairs":["R IH0 P EH1 R Z","R IY0 P EH1 R Z"],"repay":["R IY0 P EY1"],"repays":["R IY2 P EY1 Z"],"repeated":["R IH0 P IY1 T IH0 D","R IY0 P IY1 T IH0 D"],"repeating":["R IH0 P IY1 T IH0 NG","R IY0 P IY1 T IH0 NG"],"replace":["R IY2 P L EY1 S","ER0 P L EY1 S"],"replacement":["R IH0 P L EY1 S M AH0 N T"],"report":["R IY0 P AO1 R T","R IH0 P AO1 R T"],"reported":["R IY2 P AO1 R T IH0 D","R IH0 P AO1 R T IH0 D"],"reports":["R IH0 P AO1 R T S","R IY0 P AO1 R T S"],"requires":["R IY0 K W AY1 ER0 Z","R IY0 K W AY1 R Z"],"research":["R IY0 S ER1 CH","R IY1 S ER0 CH"],"researcher":["R IY1 S ER0 CH ER0"],"residents":["R EH1 Z IH0 D AH0 N T S"],"resist":["R IH0 Z IH1 S T","R IY0 Z IH1 S T"],"resisted":["R IH0 Z IH1 S T IH0 D","R IY0 Z IH1 S T IH0 D"],"resource":["R IY1 S AO0 R S"],"resources":["R IY1 S AO0 R S IH0 Z"],"respond":["R IH0 S P AA1 N D","R IY0 S P AA1 N D"],"responsibility":["R IY0 S P AA2 N S AH0 B IH1 L AH0 T IY0"],"restorer":["R IH0 S T AO1 R ER0"],"restoring":["R IH0 S T AO1 R IH0 NG"],"restrain":["R IY0 S T R EY1 N"],"restraint":["R IH0 S T R EY1 N T","R IY0 S T R EY1 N T"],"result":["R IH0 Z AH1 L T","R IY0 Z AH1 L T"],"results":["R IH0 Z AH1 L T S","R IY0 Z AH1 L T S"],"return":["R IH0 T ER1 N","R IY0 T ER1 N"],"returned":["R IH0 T ER1 N D","R IY0 T ER1 N D"],"returns":["R IH0 T ER1 N Z","R IY0 T ER1 N Z"],"reveal":["R IH0 V IY1 L","R IY0 V IY1 L"],"revealing":["R IH0 V IY1 L IH0 NG","R IY0 V IY1 L IH0 NG"],"revenues":["R EH1 V AH0 N UW2 Z","R EH1 V AH0 N Y UW2 Z"],"revision":["R IY0 V IH1 ZH AH0 N"],"reward":["R IH0 W AO1 R D","R IY0 W AO1 R D"],"rewards":["R IH0 W AO1 R D Z","R IY0 W AO1 R D Z"],"rhythm":["R IH1 DH AH0 M"],"rice":["R AY1 S"],"ride":["R AY1 D"],"right":["R AY1 T"],"rise":["R AY1 Z"],"rises":["R AY1 Z AH0 Z","R AY1 Z IH0 Z"],"rising":["R AY1 Z IH0 NG"],"risks":["R IH1 S K S"],"risky":["R IH1 S K IY0"],"rivals":["R AY1 V AH0 L Z"],"river":["R IH1 V ER0"],"river's":["R IH1 V ER0 Z"],"rivers":["R IH1 V ER0 Z"],"road":["R OW1 D"],"roads":["R OW1 D Z"],"robotic":["R OW2 B AA1 T IH0 K"],"robots":["R OW1 B AA2 T S","R OW1 B AH2 T S"],"rock":["R AA1 K"],"room":["R UW1 M"],"roots":["R UW1 T S"],"round":["R AW1 N D"],"route":["R UW1 T","R AW1 T"],"routes":["R UW1 T S","R AW1 T S","R UH1 T S"],"routine":["R UW0 T IY1 N"],"ruin":["R UW1 AH0 N","R UW1 IH0 N"],"rules":["R UW1 L Z"],"run":["R AH1 N"],"runners":["R AH1 N ER0 Z"],"runs":["R AH1 N Z"],"sabotaging":["S AE1 B AH0 T AA2 ZH IH0 NG"],"sacred":["S EY1 K R AH0 D","S EY1 K R IH0 D"],"sacrifice":["S AE1 K R AH0 F AY2 S"],"safe":["S EY1 F"],"safer":["S EY1 F ER0"],"sale":["S EY1 L"],"salt":["S AO1 L T"],"salty":["S AO1 L T IY0"],"same":["S EY1 M"],"sample":["S AE1 M P AH0 L"],"sanctions":["S AE1 NG K SH AH0 N Z"],"sat":["S AE1 T"],"satellite":["S AE1 T AH0 L AY2 T"],"satellites":["S AE1 T AH0 L AY2 T S"],"saved":["S EY1 V D"],"say":["S EY1"],"says":["S EH1 Z","S IH1 Z"],"scan":["S K AE1 N"],"scarce":["S K EH1 R S"],"schedule":["S K EH1 JH UH0 L","S K EH1 JH UW0 L"],"school":["S K UW1 L"],"schools":["S K UW1 L Z"],"science":["S AY1 AH0 N S"],"scientific":["S AY2 AH0 N T IH1 F IH0 K"],"scientists":["S AY1 AH0 N T IH0 S T S","S AY1 N T IH0 S T S","S AY1 N T IH0 S","S AY1 AH0 N T IH0 S"],"score":["S K AO1 R"],"screws":["S K R UW1 Z"],"scribe":["S K R AY1 B"],"scrolling":["S K R OW1 L IH0 NG"],"sea":["S IY1"],"seas":["S IY1 Z"],"seawater":["S IY1 W AA2 T ER0","S IY1 W AO2 T ER0"],"seaweed":["S IY1 W IY2 D"],"second":["S EH1 K AH0 N D"],"seconds":["S EH1 K AH0 N D Z"],"see":["S IY1"],"seeds":["S IY1 D Z"],"seemed":["S IY1 M D"],"seems":["S IY1 M Z"],"seen":["S IY1 N"],"seldom":["S EH1 L D AH0 M"],"select":["S AH0 L EH1 K T"],"selectivity":["S IH0 L EH2 K T IH1 V AH0 T IY0"],"sense":["S EH1 N S"],"sensors":["S EH1 N S ER0 Z"],"sent":["S EH1 N T"],"sentence":["S EH1 N T AH0 N S"],"sentences":["S EH1 N T AH0 N S AH0 Z","S EH1 N T AH0 N S IH0 Z"],"sentimentality":["S EH2 N T AH0 M EH0 N T AE1 L IH0 T IY0","S EH2 N AH0 M EH0 N T AE1 L IH0 T IY0"],"separate":["S EH1 P ER0 EY2 T","S EH1 P ER0 IH0 T","S EH1 P R AH0 T"],"serious":["S IH1 R IY0 AH0 S"],"serves":["S ER1 V Z"],"set":["S EH1 T"],"settlements":["S EH1 T AH0 L M AH0 N T S"],"several":["S EH1 V R AH0 L","S EH1 V ER0 AH0 L"],"shade":["SH EY1 D"],"shape":["SH EY1 P"],"shaped":["SH EY1 P T"],"share":["SH EH1 R"],"shared":["SH EH1 R D"],"she":["SH IY1"],"sheep":["SH IY1 P"],"shelter":["SH EH1 L T ER0"],"shifted":["SH IH1 F T IH0 D"],"shifting":["SH IH1 F T IH0 NG"],"ship":["SH IH1 P"],"shipping":["SH IH1 P IH0 NG"],"ships":["SH IH1 P S"],"shocked":["SH AA1 K T"],"shops":["SH AA1 P S"],"shore":["SH AO1 R"],"shores":["SH AO1 R Z"],"short":["SH AO1 R T"],"should":["SH UH1 D"],"show":["SH OW1"],"showers":["SH AW1 ER0 Z"],"shows":["SH OW1 Z"],"shrink":["SH R IH1 NG K"],"side":["S AY1 D"],"sides":["S AY1 D Z"],"signal":["S IH1 G N AH0 L"],"signals":["S IH1 G N AH0 L Z"],"significance":["S AH0 G N IH1 F IH0 K AH0 N S","S IH0 G N IH1 F IH0 K AH0 N S"],"signs":["S AY1 N Z"],"silk":["S IH1 L K"],"similarly":["S IH1 M AH0 L ER0 L IY0"],"simple":["S IH1 M P AH0 L"],"simply":["S IH1 M P L IY0"],"simultaneously":["S AY2 M AH0 L T EY1 N IY0 AH0 S L IY0"],"since":["S IH1 N S"],"singing":["S IH1 NG IH0 NG"],"single":["S IH1 NG G AH0 L"],"sink":["S IH1 NG K"],"sinking":["S IH1 NG K IH0 NG"],"sits":["S IH1 T S"],"skeletons":["S K EH1 L AH0 T AH0 N Z"],"sketches":["S K EH1 CH AH0 Z","S K EH1 CH IH0 Z"],"skill":["S K IH1 L"],"skills":["S K IH1 L Z"],"skimming":["S K IH1 M IH0 NG"],"sleep":["S L IY1 P"],"slept":["S L EH1 P T"],"slow":["S L OW1"],"slower":["S L OW1 ER0"],"slowly":["S L OW1 L IY0"],"small":["S M AO1 L"],"smile":["S M AY1 L"],"so":["S OW1"],"sobering":["S OW1 B ER0 IH0 NG"],"social":["S OW1 SH AH0 L"],"societies":["S AH0 S AY1 AH0 T IY0 Z"],"soft":["S AA1 F T","S AO1 F T"],"soften":["S AA1 F AH0 N","S AO1 F AH0 N"],"software":["S AO1 F T W EH2 R","S AO1 F W EH2 R"],"soil":["S OY1 L"],"soils":["S OY1 L Z"],"solar":["S OW1 L ER0"],"solid":["S AA1 L AH0 D"],"solve":["S AA1 L V"],"solved":["S AA1 L V D"],"some":["S AH1 M"],"someone":["S AH1 M W AH2 N"],"something":["S AH1 M TH IH0 NG"],"sometimes":["S AH0 M T AY1 M Z","S AH1 M T AY2 M Z"],"song":["S AO1 NG"],"songs":["S AO1 NG Z"],"soon":["S UW1 N"],"sound":["S AW1 N D"],"source":["S AO1 R S"],"space":["S P EY1 S"],"sparking":["S P AA1 R K IH0 NG"],"speak":["S P IY1 K"],"speakers":["S P IY1 K ER0 Z"],"special":["S P EH1 SH AH0 L"],"species":["S P IY1 SH IY0 Z"],"speech":["S P IY1 CH"],"speed":["S P IY1 D"],"spin":["S P IH1 N"],"sport":["S P AO1 R T"],"spread":["S P R EH1 D"],"spreading":["S P R EH1 D IH0 NG"],"spring":["S P R IH1 NG","S P ER0 IH1 NG"],"stability":["S T AH0 B IH1 L IH0 T IY0"],"stakes":["S T EY1 K S"],"stand":["S T AE1 N D"],"standard":["S T AE1 N D ER0 D"],"standards":["S T AE1 N D ER0 D Z"],"start":["S T AA1 R T"],"started":["S T AA1 R T IH0 D"],"state":["S T EY1 T"],"state's":["S T EY1 T S"],"stay":["S T EY1"],"steel":["S T IY1 L"],"step":["S T EH1 P"],"steppes":["S T EH1 P S"],"still":["S T IH1 L"],"stitched":["S T IH1 CH T"],"stitches":["S T IH1 CH IH0 Z"],"stomachs":["S T AH1 M AH0 K S"],"stone":["S T OW1 N"],"stones":["S T OW1 N Z"],"stop":["S T AA1 P"],"stopped":["S T AA1 P T"],"store":["S T AO1 R"],"stored":["S T AO1 R D"],"stories":["S T AO1 R IY0 Z"],"storms":["S T AO1 R M Z"],"story":["S T AO1 R IY0"],"straight":["S T R EY1 T"],"strains":["S T R EY1 N Z"],"strangers":["S T R EY1 N JH ER0 Z"],"streets":["S T R IY1 T S"],"strength":["S T R EH1 NG K TH","S T R EH1 NG TH"],"stress":["S T R EH1 S"],"stripped":["S T R IH1 P T"],"strong":["S T R AO1 NG"],"struggle":["S T R AH1 G AH0 L"],"student's":["S T UW1 D AH0 N T S"],"students":["S T UW1 D AH0 N T S"],"study":["S T AH1 D IY0"],"stumble":["S T AH1 M B AH0 L"],"submarines":["S AH1 B M ER0 IY2 N Z","S AH0 B M ER0 IY1 N Z"],"substituting":["S AH1 B S T IH0 T UW2 T IH0 NG"],"subtle":["S AH1 T AH0 L"],"succeed":["S AH0 K S IY1 D"],"successful":["S AH0 K S EH1 S F AH0 L"],"suddenly":["S AH1 D AH0 N L IY0"],"suggests":["S AH0 JH EH1 S T S"],"summary":["S AH1 M ER0 IY0"],"summer":["S AH1 M ER0"],"sun":["S AH1 N"],"sunlight":["S AH1 N L AY2 T"],"support":["S AH0 P AO1 R T"],"supporters":["S AH0 P AO1 R T ER0 Z"],"suppressed":["S AH0 P R EH1 S T"],"surface":["S ER1 F AH0 S"],"surprising":["S ER0 P R AY1 Z IH0 NG","S AH0 P R AY1 Z IH0 NG"],"surprisingly":["S ER0 P R AY1 Z IH0 NG L IY0","S AH0 P R AY1 Z IH0 NG L IY0"],"survey":["S ER0 V EY1","S ER1 V EY2"],"survive":["S ER0 V AY1 V"],"survives":["S ER0 V AY1 V Z"],"surviving":["S ER0 V AY1 V IH0 NG"],"survivors":["S ER0 V AY1 V ER0 Z"],"suspension":["S AH0 S P EH1 N SH AH0 N"],"sustained":["S AH0 S T EY1 N D"],"swallow":["S W AA1 L OW0","S W AO1 L OW0"],"swamps":["S W AA1 M P S","S W AO1 M P S"],"swim":["S W IH1 M"],"symptoms":["S IH1 M P T AH0 M Z"],"system":["S IH1 S T AH0 M"],"systems":["S IH1 S T AH0 M Z"],"tadpoles":["T AE1 D P OW2 L Z"],"take":["T EY1 K"],"takes":["T EY1 K S"],"tall":["T AO1 L"],"tangled":["T AE1 NG G AH0 L D"],"tank":["T AE1 NG K"],"tasty":["T EY1 S T IY0"],"taught":["T AO1 T"],"tax":["T AE1 K S"],"teacher":["T IY1 CH ER0"],"teachers":["T IY1 CH ER0 Z"],"team":["T IY1 M"],"teams":["T IY1 M Z"],"teamwork":["T IY1 M W ER2 K"],"tear":["T EH1 R","T IH1 R"],"technical":["T EH1 K N IH0 K AH0 L"],"techniques":["T EH0 K N IY1 K S"],"technology":["T EH0 K N AA1 L AH0 JH IY0"],"tells":["T EH1 L Z"],"temperature":["T EH1 M P R AH0 CH ER0","T EH1 M P ER0 AH0 CH ER0"],"temperatures":["T EH1 M P R AH0 CH ER0 Z","T EH1 M P ER0 AH0 CH ER0 Z"],"tend":["T EH1 N D"],"term":["T ER1 M"],"test":["T EH1 S T"],"testify":["T EH1 S T AH0 F AY2"],"testing":["T EH1 S T IH0 NG"],"texts":["T EH1 K S T S"],"than":["DH AE1 N","DH AH0 N"],"thank":["TH AE1 NG K"],"thanks":["TH AE1 NG K S"],"that":["DH AE1 T","DH AH0 T"],"the":["DH AH0","DH AH1","DH IY0"],"theatrical":["TH IY0 AE1 T R IH0 K AH0 L"],"their":["DH EH1 R"],"them":["DH EH1 M","DH AH0 M"],"themselves":["DH EH0 M S EH1 L V Z","DH AH0 M S EH1 L V Z"],"then":["DH EH1 N"],"there":["DH EH1 R"],"therefore":["DH EH1 R F AO2 R"],"thermometer":["TH ER0 M AA1 M AH0 T ER0"],"these":["DH IY1 Z"],"they":["DH EY1"],"thick":["TH IH1 K"],"thief":["TH IY1 F"],"thin":["TH IH1 N"],"things":["TH IH1 NG Z"],"think":["TH IH1 NG K"],"thirty":["TH ER1 D IY2","TH ER1 T IY2"],"this":["DH IH1 S","DH IH0 S"],"those":["DH OW1 Z"],"thought":["TH AO1 T"],"thousand":["TH AW1 Z AH0 N D","TH AW1 Z AH0 N"],"thousands":["TH AW1 Z AH0 N D Z","TH AW1 Z AH0 N Z"],"thread":["TH R EH1 D"],"threads":["TH R EH1 D Z"],"threatening":["TH R EH1 T AH0 N IH0 NG","TH R EH1 T N IH0 NG"],"threats":["TH R EH1 T S"],"three":["TH R IY1"],"through":["TH R UW1"],"time":["T AY1 M"],"times":["T AY1 M Z"],"timing":["T AY1 M IH0 NG"],"tiny":["T AY1 N IY0"],"to":["T UW1","T IH0","T AH0"],"today":["T AH0 D EY1","T UW0 D EY1"],"together":["T AH0 G EH1 DH ER0"],"tol":["T AO1 L"],"told":["T OW1 L D"],"tomorrow":["T AH0 M AA1 R OW2","T UW0 M AA1 R OW2"],"tongue":["T AH1 NG"],"tonnes":["T AH1 N Z"],"too":["T UW1"],"took":["T UH1 K"],"tool":["T UW1 L"],"tools":["T UW1 L Z"],"touching":["T AH1 CH IH0 NG"],"towers":["T AW1 ER0 Z"],"town":["T AW1 N"],"towns":["T AW1 N Z"],"track":["T R AE1 K"],"trade":["T R EY1 D"],"trades":["T R EY1 D Z"],"tragedy":["T R AE1 JH AH0 D IY0"],"train":["T R EY1 N"],"training":["T R EY1 N IH0 NG"],"trains":["T R EY1 N Z"],"translating":["T R AE0 N Z L EY1 T IH0 NG","T R AE1 N S L EY2 T IH0 NG"],"translation":["T R AE0 N Z L EY1 SH AH0 N","T R AE0 N S L EY1 SH AH0 N"],"translators":["T R AE0 N S L EY1 T ER0 Z","T R AE0 N Z L EY1 T ER0 Z"],"travel":["T R AE1 V AH0 L"],"travelled":["T R AE1 V AH0 L D"],"travellers":["T R AE1 V AH0 L ER0 Z"],"treat":["T R IY1 T"],"treated":["T R IY1 T IH0 D"],"treaties":["T R IY1 T IY0 Z"],"treating":["T R IY1 T IH0 NG"],"treats":["T R IY1 T S"],"tree":["T R IY1"],"trees":["T R IY1 Z"],"triumph":["T R AY1 AH0 M F"],"tropical":["T R AA1 P IH0 K AH0 L"],"trust":["T R AH1 S T"],"truths":["T R UW1 TH S"],"turn":["T ER1 N"],"turned":["T ER1 N D"],"turning":["T ER1 N IH0 NG"],"tutor":["T UW1 T ER0"],"twice":["T W AY1 S"],"two":["T UW1"],"type":["T AY1 P"],"ultraviolet":["AH2 L T R AH0 V AY1 AH0 L IH0 T"],"uncertainty":["AH0 N S ER1 T AH0 N T IY0"],"uncomfortable":["AH0 N K AH1 M F ER0 T AH0 B AH0 L"],"under":["AH1 N D ER0"],"underfunded":["AH1 N D ER0 F AH2 N D IH0 D"],"underground":["AH1 N D ER0 G R AW2 N D"],"understand":["AH2 N D ER0 S T AE1 N D"],"understanding":["AH2 N D ER0 S T AE1 N D IH0 NG"],"understood":["AH2 N D ER0 S T UH1 D"],"underwater":["AH1 N D ER0 W AO2 T ER0"],"unglamorous":["AH0 N G L AE1 M ER0 AH0 S"],"unknown":["AH0 N N OW1 N"],"unsung":["AH0 N S AH1 NG"],"until":["AH0 N T IH1 L"],"untouched":["AH0 N T AH1 CH T"],"untrained":["AH0 N T R EY1 N D"],"up":["AH1 P"],"updates":["AH0 P D EY1 T S","AH1 P D EY2 T S"],"urgent":["ER1 JH AH0 N T"],"us":["AH1 S","Y UW2 EH1 S"],"use":["Y UW1 S","Y UW1 Z"],"used":["Y UW1 Z D"],"user":["Y UW1 Z ER0"],"users":["Y UW1 Z ER0 Z"],"uses":["Y UW1 S AH0 Z","Y UW1 S IH0 Z","Y UW1 Z AH0 Z","Y UW1 Z IH0 Z"],"using":["Y UW1 Z IH0 NG"],"usually":["Y UW1 ZH AH0 W AH0 L IY0","Y UW1 ZH AH0 L IY0"],"varnish":["V AA1 R N IH0 SH"],"vast":["V AE1 S T"],"vegetables":["V EH1 JH T AH0 B AH0 L Z"],"veil":["V EY1 L"],"version":["V ER1 ZH AH0 N"],"versions":["V ER1 ZH AH0 N Z"],"very":["V EH1 R IY0"],"vest":["V EH1 S T"],"village":["V IH1 L AH0 JH","V IH1 L IH0 JH"],"villages":["V IH1 L AH0 JH AH0 Z","V IH1 L IH0 JH IH0 Z"],"vine":["V AY1 N"],"violations":["V AY0 AH0 L EY1 SH AH0 N Z"],"visibility":["V IH2 Z AH0 B IH1 L IH0 T IY0"],"visiting":["V IH1 Z IH0 T IH0 NG"],"visitors":["V IH1 Z IH0 T ER0 Z"],"voice":["V OY1 S"],"volcano":["V AA0 L K EY1 N OW0"],"volcanoes":["V AA0 L K EY1 N OW0 Z"],"volunteers":["V AA2 L AH0 N T IH1 R Z"],"wail":["W EY1 L"],"wait":["W EY1 T"],"waited":["W EY1 T IH0 D"],"waits":["W EY1 T S"],"waking":["W EY1 K IH0 NG"],"walk":["W AO1 K","W AA1 K"],"walked":["W AO1 K T"],"wall":["W AO1 L"],"wandering":["W AA1 N D ER0 IH0 NG"],"wanders":["W AA1 N D ER0 Z"],"want":["W AA1 N T","W AO1 N T"],"wanted":["W AO1 N T IH0 D"],"wants":["W AA1 N T S","W AO1 N T S"],"warehouse":["W EH1 R HH AW2 S"],"warm":["W AO1 R M"],"warming":["W AO1 R M IH0 NG"],"warn":["W AO1 R N"],"warning":["W AO1 R N IH0 NG"],"wary":["W EH1 R IY0"],"was":["W AA1 Z","W AH0 Z"],"washing":["W AA1 SH IH0 NG"],"waste":["W EY1 S T"],"wasted":["W EY1 S T IH0 D"],"watch":["W AA1 CH","W AO1 CH"],"watched":["W AA1 CH T","W AO1 CH T"],"water":["W AO1 T ER0"],"waterlogged":["W AO1 T ER0 L AA2 G D"],"waves":["W EY1 V Z"],"way":["W EY1"],"ways":["W EY1 Z"],"we":["W IY1"],"weakened":["W IY1 K AH0 N D"],"weakness":["W IY1 K N AH0 S"],"wealthy":["W EH1 L TH IY0"],"weather":["W EH1 DH ER0"],"web":["W EH1 B"],"weeds":["W IY1 D Z"],"week":["W IY1 K"],"weekends":["W IY1 K EH2 N D Z"],"weight":["W EY1 T"],"well":["W EH1 L"],"wen":["W EH1 N"],"went":["W EH1 N T"],"were":["W ER1"],"west":["W EH1 S T"],"wet":["W EH1 T"],"wetland":["W EH1 T L AE2 N D"],"wetlands":["W EH1 T L AE2 N D Z"],"what":["W AH1 T","HH W AH1 T"],"wheel":["W IY1 L","HH W IY1 L"],"when":["W EH1 N","HH W EH1 N","W IH1 N","HH W IH1 N"],"where":["W EH1 R","HH W EH1 R"],"wherever":["W EH0 R EH1 V ER0","HH W EH0 R EH1 V ER0"],"whether":["W EH1 DH ER0","HH W EH1 DH ER0"],"which":["W IH1 CH","HH W IH1 CH"],"while":["W AY1 L","HH W AY1 L"],"white":["W AY1 T","HH W AY1 T"],"who":["HH UW1"],"whole":["HH OW1 L"],"whose":["HH UW1 Z"],"why":["W AY1","HH W AY1"],"wide":["W AY1 D"],"wiggle":["W IH1 G AH0 L"],"wild":["W AY1 L D"],"wilderness":["W IH1 L D ER0 N AH0 S"],"wildlife":["W AY1 L D L AY2 F"],"will":["W IH1 L","W AH0 L"],"willingness":["W IH1 L IH0 NG N AH0 S"],"win":["W IH1 N"],"wind":["W AY1 N D","W IH1 N D"],"wine":["W AY1 N"],"wings":["W IH1 NG Z"],"wise":["W AY1 Z"],"with":["W IH1 DH","W IH1 TH","W IH0 TH","W IH0 DH"],"withdraw":["W IH0 DH D R AO1","W IH0 TH D R AO1"],"within":["W IH0 DH IH1 N","W IH0 TH IH1 N"],"without":["W IH0 TH AW1 T","W IH0 DH AW1 T"],"wolves":["W UH1 L V Z"],"word":["W ER1 D"],"words":["W ER1 D Z"],"work":["W ER1 K"],"workers":["W ER1 K ER0 Z"],"working":["W ER1 K IH0 NG"],"works":["W ER1 K S"],"world":["W ER1 L D"],"world's":["W ER1 L D Z"],"worms":["W ER1 M Z"],"worn":["W AO1 R N"],"worry":["W ER1 IY0"],"worst":["W ER1 S T"],"would":["W UH1 D"],"write":["R AY1 T"],"wrong":["R AO1 NG"],"x":["EH1 K S"],"year":["Y IH1 R"],"years":["Y IH1 R Z","Y ER0 Z"],"yellow":["Y EH1 L OW0"],"yesterday's":["Y EH1 S T ER0 D EY2 Z","Y EH1 S T ER0 D IY0 Z"],"yet":["Y EH1 T"],"you":["Y UW1"],"young":["Y AH1 NG"],"younger":["Y AH1 NG G ER0"],"your":["Y AO1 R","Y UH1 R"]};
var FUNCTION_VARIANTS={a:["AH0","EY1"],the:["DH AH0","DH IY0"],to:["T UW1","T AH0"],of:["AH1 V","AH0 V"],
and:["AE1 N D","AH0 N D","AE0 N"],for:["F AO1 R","F ER0"],can:["K AE1 N","K AH0 N"]};
Object.keys(FUNCTION_VARIANTS).forEach(function(w){
  DICT[w]=DICT[w]||[];FUNCTION_VARIANTS[w].forEach(function(v){if(DICT[w].indexOf(v)<0)DICT[w].push(v)})});
Object.keys(MANUAL).forEach(function(w){DICT[w]=MANUAL[w]});

function splitPhone(p){var m=/^([A-Z]+)([0-2])?$/.exec(String(p).trim().toUpperCase());
  return m?{base:m[1],stress:m[2]==null?-1:+m[2]}:{base:String(p).toUpperCase(),stress:-1}}
function basePhone(p){var b=splitPhone(p).base;var a=ALIASES[b]||b;return PHONE_ID[a]!=null?a:"<unk>"}
function phoneId(p){return PHONE_ID[basePhone(p)]}
function phoneIpa(p){var s=splitPhone(p);if(s.base==="AH"&&s.stress===0)return "ə";
  if(s.base==="ER"&&s.stress===0)return "ɚ";return IPA[s.base]||s.base.toLowerCase()}
function wordIpa(phones){var vowelIdx=[];phones.forEach(function(p,i){if(VOWELS[splitPhone(p).base])vowelIdx.push(i)});
  var marks={};if(vowelIdx.length>1)vowelIdx.forEach(function(pi,vi){var st=splitPhone(phones[pi]).stress;
    if(st!==1&&st!==2)return;var at=vi===0?0:(pi-vowelIdx[vi-1]===1?pi:pi-1);marks[at]=st===1?"ˈ":"ˌ"});
  return phones.map(function(p,i){return (marks[i]||"")+phoneIpa(p)}).join("")}
function dictVariants(word){if(!Object.prototype.hasOwnProperty.call(DICT,word))return null;
  var out=DICT[word].map(function(v){return v.split(/\s+/).filter(Boolean)}).filter(function(v){return v.length});
  return out.length?out:null}
function pluralise(phones){var out=phones.slice();if(!out.length)return["S"];
  var last=basePhone(out[out.length-1]);
  if(["S","Z","SH","ZH","CH","JH"].indexOf(last)>=0)out.push("IH0","Z");
  else if(["P","T","K","F","TH","S","SH","CH","HH"].indexOf(last)>=0)out.push("S");else out.push("Z");return out}
function pastTense(phones){var out=phones.slice();if(!out.length)return["D"];
  var last=basePhone(out[out.length-1]);
  if(last==="T"||last==="D")out.push("IH0","D");
  else if(["P","T","K","F","TH","S","SH","CH","HH"].indexOf(last)>=0)out.push("T");else out.push("D");return out}
var LTS_PATTERNS=[["cial",["SH","AH0","L"]],["tial",["SH","AH0","L"]],["cian",["SH","AH0","N"]],["ous",["AH0","S"]],["age",["IH0","JH"]],["ei",["EY1"]],["ey",["EY1"]],["eu",["Y","UW1"]],["ia",["IY0","AH0"]],["io",["IY0","OW0"]],["tion",["SH","AH0","N"]],["sion",["ZH","AH0","N"]],["ough",["AO1"]],["igh",["AY1"]],
["tch",["CH"]],["dge",["JH"]],["ch",["CH"]],["sh",["SH"]],["th",["TH"]],["ph",["F"]],["wh",["W"]],
["ng",["NG"]],["ck",["K"]],["qu",["K","W"]],["ee",["IY1"]],["ea",["IY1"]],["oo",["UW1"]],["ou",["AW1"]],
["ow",["OW1"]],["oi",["OY1"]],["oy",["OY1"]],["ai",["EY1"]],["ay",["EY1"]],["au",["AO1"]],["aw",["AO1"]],
["ie",["IY1"]],["er",["ER0"]],["ir",["ER1"]],["ur",["ER1"]],["ar",["AA1","R"]],["or",["AO1","R"]]];
var LTS_SINGLE={a:["AE1"],b:["B"],c:["K"],d:["D"],e:["EH1"],f:["F"],g:["G"],h:["HH"],i:["IH1"],j:["JH"],
k:["K"],l:["L"],m:["M"],n:["N"],o:["AA1"],p:["P"],q:["K"],r:["R"],s:["S"],t:["T"],u:["AH1"],v:["V"],
w:["W"],x:["K","S"],y:["IY0"],z:["Z"]};
function letterToSound(word){var w=word.toLowerCase().replace(/[^a-z]/g,"");if(!w)return["AH0"];
  var magic={a:"EY1",i:"AY1",o:"OW1",u:"UW1",e:"IY1"};
  var out=[],i=0;while(i<w.length&&!(i===w.length-1&&w[i]==="e"&&out.some(function(p){return VOWELS[splitPhone(p).base]}))){
    if(magic[w[i]]&&i+2===w.length-1&&w[w.length-1]==="e"&&"aeiou".indexOf(w[i+1])<0){out.push(magic[w[i]]);i++;continue}
    if(w[i]==="c"&&i+1<w.length&&"eiy".indexOf(w[i+1])>=0){out.push("S");i++;continue}
    if(w[i]==="n"&&i+1<w.length&&("kq".indexOf(w[i+1])>=0||(w[i+1]==="g"&&"eiy".indexOf(w[i+2]||"")<0)||(w[i+1]==="c"&&"eiyh".indexOf(w[i+2]||"")<0))){out.push("NG");i++;continue} /* sonoro-n-assimilation-v1 */
    var matched=false;for(var k=0;k<LTS_PATTERNS.length;k++){var pat=LTS_PATTERNS[k];
      if(w.startsWith(pat[0],i)){out=out.concat(pat[1]);i+=pat[0].length;matched=true;break}}
    if(matched)continue;
    if(i+1<w.length&&w[i]===w[i+1]&&"aeiou".indexOf(w[i])<0){if(LTS_SINGLE[w[i]])out=out.concat(LTS_SINGLE[w[i]]);i+=2;continue}
    if(w[i]==="y"&&i===0)out.push("Y");else if(LTS_SINGLE[w[i]])out=out.concat(LTS_SINGLE[w[i]]);i++}
  if(!out.length)return["AH0"];var stressed=false;
  return out.map(function(p){var s=splitPhone(p);if(!VOWELS[s.base])return p;
    if(stressed)return s.base+"0";stressed=true;return s.base+"1"})}
function morphVariants(word){
  if(word.endsWith("'s")&&word.length>2){var a=dictVariants(word.slice(0,-2));if(a)return a.map(pluralise)}
  if(word.endsWith("'")&&word.length>1){var b=dictVariants(word.slice(0,-1));if(b)return b}
  if(word.indexOf("-")>=0){var parts=word.split("-").filter(Boolean);
    if(parts.length>=2){var joined=[];parts.forEach(function(part){var v=dictVariants(part)||morphVariants(part);
      joined=joined.concat(v?v[0]:letterToSound(part))});if(joined.length)return[joined]}}
  if(word.endsWith("ies")&&word.length>4){var c=dictVariants(word.slice(0,-3)+"y");if(c)return c.map(pluralise)}
  if(word.endsWith("es")&&word.length>3){var stems=[word.slice(0,-2),word.slice(0,-1)];
    for(var i=0;i<stems.length;i++){var d=dictVariants(stems[i]);if(d)return d.map(pluralise)}}
  if(word.endsWith("s")&&word.length>2){var e=dictVariants(word.slice(0,-1));if(e)return e.map(pluralise)}
  if(word.endsWith("ied")&&word.length>4){var f=dictVariants(word.slice(0,-3)+"y");if(f)return f.map(pastTense)}
  if(word.endsWith("ed")&&word.length>3){var past=[word.slice(0,-2),word.slice(0,-1)];
    if(word.length>4&&word[word.length-3]===word[word.length-4])past.push(word.slice(0,-3));
    for(var j=0;j<past.length;j++){var g=dictVariants(past[j]);if(g)return g.map(pastTense)}}
  if(word.endsWith("ing")&&word.length>4){var ing=[word.slice(0,-3),word.slice(0,-3)+"e"];
    if(word.length>5&&word[word.length-4]===word[word.length-5])ing.push(word.slice(0,-4));
    for(var k=0;k<ing.length;k++){var h=dictVariants(ing[k]);
      if(h)return h.map(function(v){return v.concat(["IH0","NG"])})}}
  var suffixes=[["ly",["L","IY0"]],["ness",["N","AH0","S"]],["ment",["M","AH0","N","T"]],
    ["ful",["F","AH0","L"]],["less",["L","AH0","S"]],["able",["AH0","B","AH0","L"]],
    ["er",["ER0"]],["est",["AH0","S","T"]]];
  for(var s=0;s<suffixes.length;s++){var suf=suffixes[s][0];
    if(word.endsWith(suf)&&word.length>suf.length+2){
      var cand=[word.slice(0,-suf.length),word.slice(0,-suf.length)+"e"];
      if(cand[0].endsWith("i"))cand.push(cand[0].slice(0,-1)+"y");
      for(var q=0;q<cand.length;q++){var v2=dictVariants(cand[q]);
        if(v2)return v2.map(function(v){return v.concat(suffixes[s][1])})}}}
  return null}
function britishVariant(phones){var out=[],changed=false;
  for(var i=0;i<phones.length;i++){var s=splitPhone(phones[i]),next=phones[i+1]?splitPhone(phones[i+1]).base:null;
    if(s.base==="ER"&&(!next||!VOWELS[next])){out.push("AH"+(s.stress<0?"0":s.stress));changed=true;continue}
    if(s.base==="R"&&(!next||!VOWELS[next])){changed=true;continue}
    out.push(phones[i])}
  return changed&&out.length?out:null}
function makeWord(display){var clean=display.replace(/[’]/g,"'").trim().toLowerCase();
  var variants=dictVariants(clean),source="dictionary";
  if(!variants){variants=morphVariants(clean);source="morphology"}
  if(!variants){variants=[letterToSound(clean)];source="letter-to-sound"}
  var extra=[];variants.forEach(function(v){var b=britishVariant(v);
    if(b&&!variants.some(function(x){return x.join(" ")===b.join(" ")}))extra.push(b)});
  variants=variants.concat(extra).slice(0,6);
  return resolveWord({text:display,variants:variants,source:source},variants,0)}
function resolveWord(word,variants,index){var phones=variants[index].slice();
  return{text:word.text,phones:phones,variants:variants,chosen:index,ipa:wordIpa(phones),
    phoneIds:phones.map(phoneId),basePhones:phones.map(basePhone),
    stress:phones.map(function(p){return splitPhone(p).stress}),
    syllables:phones.filter(function(p){return VOWELS[splitPhone(p).base]}).length,source:word.source}}
var NUMBER_WORDS={0:"zero",1:"one",2:"two",3:"three",4:"four",5:"five",6:"six",7:"seven",8:"eight",
9:"nine",10:"ten",11:"eleven",12:"twelve",13:"thirteen",14:"fourteen",15:"fifteen",16:"sixteen",
17:"seventeen",18:"eighteen",19:"nineteen",20:"twenty",30:"thirty",40:"forty",50:"fifty",60:"sixty",
70:"seventy",80:"eighty",90:"ninety",100:"hundred",1000:"thousand"};
function numberToWords(token){if(NUMBER_WORDS[token])return[NUMBER_WORDS[token]];
  var n=parseInt(token,10);if(!isFinite(n))return[token];
  if(n<100){var tens=String(Math.floor(n/10)*10),ones=String(n%10);
    return ones==="0"?[NUMBER_WORDS[tens]]:[NUMBER_WORDS[tens],NUMBER_WORDS[ones]]}
  return String(token).split("").map(function(d){return NUMBER_WORDS[d]})}
function phonemize(text){var tokens=String(text||"").match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+/g)||[],words=[];
  tokens.forEach(function(tok){if(/^\d+$/.test(tok))numberToWords(tok).forEach(function(w){words.push(makeWord(w))});
    else words.push(makeWord(tok))});return words}

/* ---------- CTC alignment and GOP ---------- */
function logAdd(a,b){if(a<=NEG/2)return b;if(b<=NEG/2)return a;var m=Math.max(a,b);
  return m+Math.log(Math.exp(a-m)+Math.exp(b-m))}
function logSum(values){var m=NEG;for(var i=0;i<values.length;i++)if(values[i]>m)m=values[i];
  if(m<=NEG/2)return NEG;var s=0;for(var j=0;j<values.length;j++)s+=Math.exp(values[j]-m);return m+Math.log(s)}
function logSoftmax(logits,frames){var out=new Float64Array(frames*VOCAB);
  for(var t=0;t<frames;t++){var off=t*VOCAB,max=-Infinity,i;
    for(i=0;i<VOCAB;i++)if(logits[off+i]>max)max=logits[off+i];
    var sum=0;for(i=0;i<VOCAB;i++)sum+=Math.exp(logits[off+i]-max);
    var lse=max+Math.log(sum);for(i=0;i<VOCAB;i++)out[off+i]=logits[off+i]-lse}return out}
function minFrames(ids){var extra=0;for(var i=0;i<ids.length-1;i++)if(ids[i]===ids[i+1])extra++;return ids.length+extra}
function ctcLogLik(logp,frames,ids,startFrame,endFrame){
  startFrame=Math.max(0,startFrame||0);endFrame=Math.min(frames,endFrame==null?frames:endFrame);
  var T=endFrame-startFrame,L=ids.length;if(T<=0)return NEG;
  if(!L){var total=0;for(var t=0;t<T;t++)total+=logp[(startFrame+t)*VOCAB+BLANK];return total}
  if(minFrames(ids)>T)return NEG;
  var states=2*L+1,ext=new Int32Array(states),skip=new Uint8Array(states),s;
  ext.fill(BLANK);for(s=0;s<L;s++)ext[2*s+1]=ids[s];
  for(s=3;s<states;s+=2)if(ext[s]!==ext[s-2])skip[s]=1;
  var prev=new Float64Array(states),cur=new Float64Array(states);prev.fill(NEG);
  prev[0]=logp[startFrame*VOCAB+ext[0]];if(states>1)prev[1]=logp[startFrame*VOCAB+ext[1]];
  for(var f=1;f<T;f++){var off=(startFrame+f)*VOCAB;
    for(s=0;s<states;s++){var v=prev[s];if(s>0)v=logAdd(v,prev[s-1]);
      if(skip[s])v=logAdd(v,prev[s-2]);cur[s]=v+logp[off+ext[s]]}
    var tmp=prev;prev=cur;cur=tmp}
  return states===1?prev[0]:logAdd(prev[states-1],prev[states-2])}
function gopAf(logp,frames,ids){var L=ids.length,out=new Float32Array(L);
  if(!L||!frames||minFrames(ids)>frames)return{fullLL:NEG,gop:out};
  var states=2*L+1,ext=new Int32Array(states),skipF=new Uint8Array(states),skipB=new Uint8Array(states),s,t;
  ext.fill(BLANK);for(s=0;s<L;s++)ext[2*s+1]=ids[s];
  for(s=3;s<states;s+=2)if(ext[s]!==ext[s-2])skipF[s]=1;
  for(s=1;s<states-2;s+=2)if(ext[s]!==ext[s+2])skipB[s]=1;
  var fwd=new Float64Array(frames*states),bwd=new Float64Array(frames*states);
  fwd.fill(NEG);fwd[0]=logp[ext[0]];if(states>1)fwd[1]=logp[ext[1]];
  for(t=1;t<frames;t++){var off=t*VOCAB,row=t*states,prow=(t-1)*states;
    for(s=0;s<states;s++){var v=fwd[prow+s];if(s>0)v=logAdd(v,fwd[prow+s-1]);
      if(skipF[s])v=logAdd(v,fwd[prow+s-2]);fwd[row+s]=v+logp[off+ext[s]]}}
  var last=(frames-1)*states,fullLL=states===1?fwd[last]:logAdd(fwd[last+states-1],fwd[last+states-2]);
  if(fullLL<=NEG/2)return{fullLL:fullLL,gop:out};
  if(L===1){var blank=0;for(t=0;t<frames;t++)blank+=logp[t*VOCAB+BLANK];
    out[0]=blank<=NEG/2?0:fullLL-blank;return{fullLL:fullLL,gop:out}}
  bwd.fill(NEG);bwd[last+states-1]=logp[(frames-1)*VOCAB+ext[states-1]];
  bwd[last+states-2]=logp[(frames-1)*VOCAB+ext[states-2]];
  for(t=frames-2;t>=0;t--){var off2=t*VOCAB,row2=t*states,nrow=(t+1)*states;
    for(s=0;s<states;s++){var v2=bwd[nrow+s];if(s<states-1)v2=logAdd(v2,bwd[nrow+s+1]);
      if(skipB[s])v2=logAdd(v2,bwd[nrow+s+2]);bwd[row2+s]=v2+logp[off2+ext[s]]}}
  var terms=new Float64Array(frames),i;
  terms[0]=bwd[3];for(t=1;t<frames;t++)terms[t]=fwd[(t-1)*states]+bwd[t*states+3];
  var removed=logSum(terms);out[0]=removed<=NEG/2?0:fullLL-removed;
  var mid=new Float64Array(Math.max(1,frames-1));
  for(i=1;i<L-1;i++){if(frames<=1){out[i]=0;continue}mid.fill(NEG);
    var distinct=ids[i-1]!==ids[i+1];
    for(t=1;t<frames;t++){var prow2=(t-1)*states;
      var left=distinct?logAdd(fwd[prow2+2*i],fwd[prow2+2*i-1]):fwd[prow2+2*i];
      mid[t-1]=left+bwd[t*states+2*i+3]}
    removed=logSum(mid);out[i]=removed<=NEG/2?0:fullLL-removed}
  var endTerms=new Float64Array(2);
  endTerms[0]=fwd[last+2*L-3];endTerms[1]=fwd[last+2*L-2];
  removed=logSum(endTerms);out[L-1]=removed<=NEG/2?0:fullLL-removed;
  return{fullLL:fullLL,gop:out}}
function viterbiSpans(logp,frames,ids){var L=ids.length;
  if(!L)return[];if(!frames)return ids.map(function(){return[0,0]});
  if(minFrames(ids)>frames)return ids.map(function(_,i){
    var a=Math.floor(i*frames/L),b=Math.max(a+1,Math.floor((i+1)*frames/L));return[a,Math.min(frames,b)]});
  var states=2*L+1,ext=new Int32Array(states);ext.fill(BLANK);
  for(var s=0;s<L;s++)ext[2*s+1]=ids[s];
  var score=new Float64Array(frames*states),back=new Uint8Array(frames*states);
  score.fill(NEG);score[0]=logp[ext[0]];if(states>1)score[1]=logp[ext[1]];
  for(var t=1;t<frames;t++){var off=t*VOCAB,row=t*states,prow=(t-1)*states;
    for(s=0;s<states;s++){var best=score[prow+s],choice=0;
      if(s>0&&score[prow+s-1]>best){best=score[prow+s-1];choice=1}
      if(s>=2&&ext[s]!==BLANK&&ext[s]!==ext[s-2]&&score[prow+s-2]>best){best=score[prow+s-2];choice=2}
      score[row+s]=best+logp[off+ext[s]];back[row+s]=choice}}
  var state=score[(frames-1)*states+states-1]>=score[(frames-1)*states+states-2]?states-1:states-2;
  var path=new Int32Array(frames);
  for(t=frames-1;t>=0;t--){path[t]=state;if(t>0)state=Math.max(0,state-back[t*states+state])}
  var spans=[];
  for(var i=0;i<L;i++){var target=2*i+1,start=-1,end=-1;
    for(t=0;t<frames;t++)if(path[t]===target){if(start<0)start=t;end=t}
    if(start>=0)spans.push([start,end+1]);
    else{var prevEnd=spans.length?spans[spans.length-1][1]:0;
      spans.push([Math.min(prevEnd,frames-1),Math.min(prevEnd+1,frames)])}}
  return spans}
function chooseVariants(logp,frames,words){
  /* Anchor each word's variant choice to its forced-alignment window, so a
     neighbouring word's sounds cannot win the comparison. */
  var ids=[];words.forEach(function(w){ids=ids.concat(w.phoneIds)});
  var spans=frames>0&&ids.length?viterbiSpans(logp,frames,ids):[];
  var before=0;
  return words.map(function(word){var chosen=word;
    if(word.variants.length>1&&frames>0&&spans.length){
      var first=spans[before],last=spans[before+word.phones.length-1];
      var start=Math.max(0,first[0]-4),end=Math.min(frames,last[1]+4);
      if(end-start<3){start=Math.max(0,start-3);end=Math.min(frames,end+3)}
      var best=-Infinity,bestIndex=0;
      word.variants.forEach(function(variant,vi){
        var ll=ctcLogLik(logp,frames,variant.map(phoneId),start,end);
        if(ll>best+1e-4){best=ll;bestIndex=vi}});
      chosen=resolveWord(word,word.variants,bestIndex)}
    before+=word.phones.length;return chosen})}

/* ---------- audio preparation and prosody ---------- */
function gainNormalise(pcm){var out=new Float32Array(pcm.length),sum=0,peak=0,i;
  for(i=0;i<pcm.length;i++){sum+=pcm[i]*pcm[i];peak=Math.max(peak,Math.abs(pcm[i]))}
  var rms=pcm.length?Math.sqrt(sum/pcm.length):0;
  if(rms<1e-4){for(i=0;i<pcm.length;i++)out[i]=Math.max(-0.99,Math.min(0.99,pcm[i]));return out}
  var gain=Math.min(Math.pow(10,-20/20)/rms,Math.pow(10,24/20),0.99/Math.max(peak,1e-7));
  for(i=0;i<pcm.length;i++)out[i]=Math.max(-0.99,Math.min(0.99,pcm[i]*gain));return out}
function zNormalise(pcm){var out=new Float32Array(pcm.length),mean=0,i;
  for(i=0;i<pcm.length;i++)mean+=pcm[i];mean=pcm.length?mean/pcm.length:0;
  var variance=0;for(i=0;i<pcm.length;i++)variance+=(pcm[i]-mean)*(pcm[i]-mean);
  var sd=Math.sqrt((pcm.length?variance/pcm.length:0)+1e-7);
  for(i=0;i<pcm.length;i++)out[i]=(pcm[i]-mean)/sd;return out}
function median(values){if(!values.length)return 0;var sorted=Float64Array.from(values).sort();
  var mid=sorted.length>>1;return sorted.length%2?sorted[mid]:(sorted[mid-1]+sorted[mid])/2}
function prosodyFrames(pcm,frames){var hop=320,win=640,energy=new Float32Array(frames),
  f0=new Float32Array(frames),voiced=new Float32Array(frames);
  energy.fill(-60);var hann=new Float32Array(win),i;
  for(i=0;i<win;i++)hann[i]=0.5-0.5*Math.cos(2*Math.PI*i/(win-1));
  var padded=new Float32Array(pcm.length+win);padded.set(pcm,win/2);
  var minLag=Math.floor(16000/450),maxLag=Math.min(win-1,Math.floor(16000/75));
  var windowed=new Float32Array(win);
  for(var frame=0;frame<frames;frame++){var start=frame*hop;if(start+win>padded.length)break;
    var sumSq=0,sum=0;for(i=0;i<win;i++){var v=padded[start+i];sumSq+=v*v;sum+=v}
    var rms=Math.sqrt(sumSq/win+1e-12);
    energy[frame]=Math.max(-60,20*Math.log10(Math.max(rms,1e-6)));
    if(rms<0.015)continue;var mean=sum/win,energyWin=0;
    for(i=0;i<win;i++){windowed[i]=(padded[start+i]-mean)*hann[i];energyWin+=windowed[i]*windowed[i]}
    if(energyWin<=1e-9)continue;var bestLag=0,bestCorr=-Infinity;
    for(var lag=minLag;lag<=maxLag;lag++){var corr=0;
      for(i=0;i<win-lag;i++)corr+=windowed[i]*windowed[i+lag];
      corr/=energyWin;if(corr>bestCorr){bestCorr=corr;bestLag=lag}}
    if(bestCorr>=0.45){f0[frame]=16000/(minLag+bestLag-minLag);f0[frame]=16000/bestLag;voiced[frame]=1}}
  return{energyDb:energy,f0Hz:f0,voiced:voiced}}
function decodeAudioBlob(blob){return blob.arrayBuffer().then(function(buffer){
  var AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)throw new Error("This browser cannot decode audio for phoneme scoring.");
  var ctx=new AC();
  return ctx.decodeAudioData(buffer.slice(0)).then(function(audio){
    var length=audio.length,mono=new Float32Array(length),channels=audio.numberOfChannels;
    for(var c=0;c<channels;c++){var data=audio.getChannelData(c);
      for(var i=0;i<length;i++)mono[i]+=data[i]/channels}
    var rate=audio.sampleRate;ctx.close();
    if(rate===16000)return mono;
    var outLength=Math.max(1,Math.round(length*16000/rate)),out=new Float32Array(outLength);
    for(var j=0;j<outLength;j++){var pos=j*rate/16000,idx=Math.floor(pos),frac=pos-idx;
      var a=mono[Math.min(idx,length-1)],b=mono[Math.min(idx+1,length-1)];out[j]=a+(b-a)*frac}
    return out},function(err){ctx.close();throw err})})}

/* ---------- feature construction ---------- */
function buildFeatures(logp,acoustic,frames,hidden,words,prosody){
  var ids=[];words.forEach(function(w){ids=ids.concat(w.phoneIds)});
  var total=ids.length,spans=viterbiSpans(logp,frames,ids),gopResult=gopAf(logp,frames,ids);
  var features=new Float32Array(total*52),embeddings=new Float32Array(total*hidden);
  var phoneIds=new BigInt64Array(total),meta=[],wordPhoneIndexes=[],cursor=0;
  words.forEach(function(word,wi){var indexes=[];
    word.phones.forEach(function(phone,pi){var k=cursor++;indexes.push(k);
      var span=spans[k],start=span[0],end=span[1];
      var wideStart=end-start<=1?Math.max(0,start-1):start;
      var wideEnd=end-start<=1?Math.min(frames,end+1):end;
      var id=ids[k],phoneIndex=Math.max(0,id-PHONE_OFFSET);phoneIds[k]=BigInt(id);
      var embStart=Math.max(0,Math.min(frames-1,start)),embEnd=Math.max(embStart+1,Math.min(frames,end));
      var inv=1/(embEnd-embStart);
      for(var f=embStart;f<embEnd;f++)for(var d=0;d<hidden;d++)
        embeddings[k*hidden+d]+=acoustic[f*hidden+d]*inv;
      var posterior=new Float64Array(39),weightTotal=0;
      for(f=wideStart;f<wideEnd;f++){var off=f*VOCAB;
        var speech=Math.max(1e-4,Math.min(1,1-Math.exp(logp[off+BLANK])-Math.exp(logp[off+SIL])));
        weightTotal+=speech;
        for(var q=0;q<39;q++)posterior[q]+=Math.exp(logp[off+PHONE_OFFSET+q])*speech}
      var maxLogp=NEG,blankFrames=0;
      for(f=start;f<end;f++){var o=f*VOCAB;if(logp[o+id]>maxLogp)maxLogp=logp[o+id];
        if(Math.exp(logp[o+BLANK])>0.7)blankFrames++}
      var bestLog=-Infinity,competingLog=-Infinity,competing=0,base=k*52;
      for(q=0;q<39;q++){var prob=Math.max(1e-9,Math.min(1,posterior[q]/Math.max(weightTotal,1e-9)));
        var lp=Math.log(prob);features[base+q]=lp;if(lp>bestLog)bestLog=lp;
        if(q!==phoneIndex&&lp>competingLog){competingLog=lp;competing=q}}
      var lpr=features[base+phoneIndex]-bestLog,lpm=features[base+phoneIndex]-competingLog;
      var canonicalProb=Math.exp(maxLogp),blankRatio=end>start?blankFrames/(end-start):1;
      var gop=gopResult.gop[k];
      var deleted=(gop<=0.15&&canonicalProb<0.25)||(gop<-0.5&&canonicalProb<0.45);
      var startMs=Math.round(start*20*10)/10,endMs=Math.round(end*20*10)/10;
      var durationMs=Math.max(0,endMs-startMs);
      var position=word.phones.length===1?3:pi===0?0:pi===word.phones.length-1?2:1;
      features[base+39]=Math.max(-15,Math.min(0,lpr));
      features[base+40]=Math.max(-15,Math.min(15,lpm));
      features[base+41]=Math.max(-15,Math.min(15,gop));
      features[base+42]=canonicalProb;features[base+43]=blankRatio;
      features[base+44]=Math.log1p(durationMs/100);features[base+45+position]=1;
      var stress=word.stress[pi];features[base+51]=stress===1?1:stress===2?0.5:0;
      var zs=deleted?Math.max(0,Math.min(0.45,0.35*Math.exp(Math.min(gop,0))))
        :Math.max(0,Math.min(2,2*(0.4*Math.exp(0.45*Math.min(lpr,0))
          +0.3/(1+Math.exp(-0.9*(lpm+0.5)))+0.3/(1+Math.exp(-0.65*(gop-0.5))))));
      meta[k]={lpr:lpr,lpm:lpm,gopAf:gop,canonicalProb:canonicalProb,blankRatio:blankRatio,
        isDeleted:deleted,competingPhone:deleted?"<del>":PHONES[competing],
        startFrame:start,endFrame:end,startMs:startMs,endMs:endMs,zsScore:zs};
    });wordPhoneIndexes.push(indexes)});
  var wordEnergy=new Float64Array(words.length),wordF0=new Float64Array(words.length);
  words.forEach(function(word,wi){var indexes=wordPhoneIndexes[wi];if(!indexes.length)return;
    var start=Math.max(0,Math.min(frames-1,meta[indexes[0]].startFrame));
    var end=Math.max(start+1,Math.min(frames,meta[indexes[indexes.length-1]].endFrame));
    var sum=0,pitches=[];for(var f=start;f<end;f++){sum+=prosody.energyDb[f];
      if(prosody.voiced[f]>0.5)pitches.push(prosody.f0Hz[f])}
    wordEnergy[wi]=sum/(end-start);wordF0[wi]=pitches.length?median(pitches):0});
  var prominence=new Float64Array(total),stressMargin=words.map(function(){return 1});
  words.forEach(function(word,wi){var stressed=[],unstressed=[];
    wordPhoneIndexes[wi].forEach(function(k,pi){var m=meta[k];
      var start=Math.max(0,Math.min(frames-1,m.startFrame));
      var end=Math.max(start+1,Math.min(frames,m.endFrame)),sum=0,pitches=[];
      for(var f=start;f<end;f++){sum+=prosody.energyDb[f];
        if(prosody.voiced[f]>0.5)pitches.push(prosody.f0Hz[f])}
      var energyDelta=sum/(end-start)-wordEnergy[wi],pitchDelta=0;
      if(pitches.length&&wordF0[wi]>1)pitchDelta=12*Math.log2(Math.max(median(pitches),1)/wordF0[wi]);
      var duration=Math.max(0,m.endMs-m.startMs);
      /* stress-calibration-v2: normalise duration for intrinsic vowel
         length (diphthongs/long vowels are naturally longer) and
         discount word-final lengthening on unstressed vowels, both of
         which inflated unstressed prominence and caused false alarms. */
      var intrinsic={AH:0.65,IH:0.75,UH:0.85,EH:0.9,ER:1,AA:1.05,AE:1.1,
        IY:1.1,AO:1.15,EY:1.15,UW:1.15,OW:1.2,AY:1.25,AW:1.3,OY:1.3}[word.basePhones[pi]]||1;
      prominence[k]=0.45*(energyDelta/5)+0.3*(pitchDelta/3)
        +0.25*Math.log1p(duration/(80*intrinsic));
      if(VOWELS[word.basePhones[pi]]&&word.stress[pi]===0
        &&!word.basePhones.slice(pi+1).some(function(b){return VOWELS[b]}))
        prominence[k]-=0.08;
      features[k*52+49]=Math.max(-3,Math.min(3,energyDelta/10));
      features[k*52+50]=Math.max(-3,Math.min(3,pitchDelta/6));
      if(VOWELS[word.basePhones[pi]]){if(word.stress[pi]===1)stressed.push(k);else if(word.stress[pi]===0)unstressed.push(k)}}); /* stress-calibration-v2: secondary stress (2) is not an unstressed rival */
    if(stressed.length&&unstressed.length){
      stressMargin[wi]=Math.max.apply(null,stressed.map(function(k){return prominence[k]}))
        -Math.max.apply(null,unstressed.map(function(k){return prominence[k]}))}});
  return{ids:ids,features:features,embeddings:embeddings,phoneIds:phoneIds,meta:meta,
    fullLL:gopResult.fullLL,stressMargin:stressMargin,wordPhoneIndexes:wordPhoneIndexes}}

/* ---------- lazy embedded model/runtime chunks ---------- */
var MANIFEST={"version": "opengop-distilhubert-int8-fp16storage-v1", "parts": [{"name": "encoder", "chunkStart": 0, "chunks": 34, "gzipBytes": 26703625, "rawBytes": 32624836, "sha256": "827a660cdb11da8e3dd5488544f57d5608e1063eb0989ec400bc2dd920e9e86c"}, {"name": "scorer", "chunkStart": 34, "chunks": 6, "gzipBytes": 4559445, "rawBytes": 5127616, "sha256": "ecd13cb40a479e2995d74ce93ec35f3323e8bcdb66668aa58e792b1f7f222bb8"}, {"name": "wasm", "chunkStart": 40, "chunks": 5, "gzipBytes": 3792479, "rawBytes": 14848852, "sha256": "4b884c203b0fa48d057be3332c65513ff85aa3c5bddd6946acc0fab7ecda001d"}], "chunkCount": 45};
var HUBERT_MANIFEST={"version": "opengop-hubert-base-int8-v1", "parts": [{"name": "encoder", "chunkStart": 0, "chunks": 23, "gzipBytes": 91455840, "rawBytes": 121957343, "sha256": "52073a1966eb1c41563b171e4bdc0589306e0081990558865723dae8d883096b"}, {"name": "scorer", "chunkStart": 23, "chunks": 3, "gzipBytes": 8984284, "rawBytes": 9859171, "sha256": "e9a935230b548bb70dc4dc5cb77e35d4980949dff6484209e04bf5e9e33dd3eb"}], "chunkCount": 26};
var loadPromise=null,sessions=null,assetBaseOverride="";
function setAssetBase(base){assetBaseOverride=base||""}
function assetUrl(rel){if(assetBaseOverride)return new URL(rel.replace(/^assets\/phoneme\//,""),assetBaseOverride).href;
  if(window.__speakupAssetUrl)return window.__speakupAssetUrl(rel);
  return new URL(rel,document.baseURI).href}
function loadScript(rel){return new Promise(function(resolve,reject){
  var script=document.createElement("script");script.src=assetUrl(rel);script.async=false;
  script.onload=function(){script.remove();resolve()};
  script.onerror=function(){script.remove();reject(new Error("Could not load "+rel+" from this page."))};
  document.head.appendChild(script)})}
var BASE85_ALPHABET="!#%&()*+,-./0123456789:;=?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[]^_abcdefghijklmnopqrstuvwxyz{|";
var BASE85_LOOKUP={};for(var bi=0;bi<BASE85_ALPHABET.length;bi++)BASE85_LOOKUP[BASE85_ALPHABET[bi]]=bi;
function decodeBase85(text,expectedLength){var out=new Uint8Array(expectedLength),pos=0;
  for(var i=0;i<text.length;i+=5){var group=text.slice(i,i+5),value=0;
    for(var j=0;j<5;j++){var digit=j<group.length?BASE85_LOOKUP[group[j]]:84;
      if(digit==null)throw new Error("A phoneme model chunk is damaged.");
      value=value*85+digit}
    var bytes=group.length===5?4:group.length-1;
    for(var b=0;b<bytes&&pos<expectedLength;b++)
      out[pos++]=(value>>>((3-b)*8))&255}
  if(pos!==expectedLength)throw new Error("A phoneme model chunk has the wrong length.");
  return out}
function gunzip(bytes){if(typeof DecompressionStream==="undefined")
    return Promise.reject(new Error("This browser cannot unpack the phoneme model. Use current Chrome or Edge."));
  var stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Response(stream).arrayBuffer()}
function sha256Hex(buffer){if(!window.crypto||!crypto.subtle)return Promise.resolve("");
  return crypto.subtle.digest("SHA-256",buffer).then(function(digest){
    return Array.from(new Uint8Array(digest)).map(function(b){return b.toString(16).padStart(2,"0")}).join("")})}
function loadPart(part,progress,doneBytes,totalBytes){
  var storeName=part.store||"__speakupPhonemeChunks",prefix=part.prefix||"chunk-";
  window[storeName]=window[storeName]||[];
  var indexes=[];for(var i=0;i<part.chunks;i++)indexes.push(part.chunkStart+i);
  var loaded=0;
  function loadBatch(offset){if(offset>=indexes.length)return Promise.resolve();
    var batch=indexes.slice(offset,offset+4);
    return Promise.all(batch.map(function(index){
      if(window[storeName][index])return Promise.resolve();
      return loadScript("assets/phoneme/"+prefix+String(index).padStart(3,"0")+".js")
    })).then(function(){loaded+=batch.length;
      if(progress)progress({stage:"model",loadedBytes:doneBytes+part.gzipBytes*loaded/part.chunks,
        totalBytes:totalBytes,message:"Loading phoneme model… "+Math.round(100*(doneBytes+part.gzipBytes*loaded/part.chunks)/totalBytes)+"%"});
      return loadBatch(offset+4)})}
  return loadBatch(0).then(function(){
    var text=indexes.map(function(index){var chunk=window[storeName][index];
      if(!chunk)throw new Error("Phoneme model chunk "+index+" did not load.");return chunk}).join("");
    indexes.forEach(function(index){window[storeName][index]=null});
    return gunzip(decodeBase85(text,part.gzipBytes))}).then(function(buffer){
    if(buffer.byteLength!==part.rawBytes)throw new Error(part.name+" unpacked to the wrong size.");
    return sha256Hex(buffer).then(function(hash){
      if(hash&&part.sha256&&hash!==part.sha256)throw new Error(part.name+" failed its integrity check.");
      return buffer})})}
function loadSessionsFor(manifest,modelName,progress){
  var totalBytes=manifest.parts.reduce(function(n,p){return n+p.gzipBytes},0),done=0,buffers={};
  var runtime=(window.ort&&window.__speakupOrtGlue)?Promise.resolve():
    loadScript("assets/phoneme/ort-glue.js").then(function(){
    return loadScript("assets/phoneme/ort.js")});
  return runtime.then(function(){
    if(!window.ort||!window.__speakupOrtGlue)throw new Error("The phoneme runtime did not start.");
    var chain=Promise.resolve();
    manifest.parts.forEach(function(part){chain=chain.then(function(){
      return loadPart(part,progress,done,totalBytes).then(function(buffer){
        buffers[part.name]=buffer;done+=part.gzipBytes})})});
    /* wasm runtime part always comes from the distil manifest chunk set */
    if(!buffers.wasm&&manifest!==MANIFEST){
      var wasmPart=MANIFEST.parts.filter(function(p){return p.name==="wasm"})[0];
      chain=chain.then(function(){return loadPart(wasmPart,null,0,1).then(function(b){buffers.wasm=b})})}
    return chain}).then(function(){
    if(progress)progress({stage:"compile",loadedBytes:totalBytes,totalBytes:totalBytes,
      message:"Starting the phoneme model…"});
    ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.simd=true;
    ort.env.wasm.wasmBinary=new Uint8Array(buffers.wasm);
    return ort.InferenceSession.create(new Uint8Array(buffers.encoder),{executionProviders:["wasm"]})
      .then(function(encoder){
        return ort.InferenceSession.create(new Uint8Array(buffers.scorer),{executionProviders:["wasm"]})
          .then(function(scorer){return{encoder:encoder,scorer:scorer,modelName:modelName}})})})}
function ensureSessions(progress){if(sessions)return Promise.resolve(sessions);
  if(loadPromise)return loadPromise;
  var hubertParts=HUBERT_MANIFEST.parts.map(function(p){
    return Object.assign({},p,{store:"__sonoroHubertChunks",prefix:"hubert-chunk-"})});
  var hubertManifest={version:HUBERT_MANIFEST.version,parts:hubertParts};
  var timedOut=false;
  var hubert=loadSessionsFor(hubertManifest,"HuBERT-base",progress);
  var slow=new Promise(function(_,reject){setTimeout(function(){
    timedOut=true;reject(new Error("bigger model too slow to load"))},180000)});
  loadPromise=Promise.race([hubert,slow]).catch(function(err){
    if(progress)progress({stage:"model",message:"Bigger model unavailable ("+
      (timedOut?"too slow":"load failed")+"), using the smaller model…"});
    return loadSessionsFor(MANIFEST,"DistilHuBERT",progress)
  }).then(function(active){sessions=active;return sessions})
  .catch(function(err){loadPromise=null;throw err});
  return loadPromise}

/* ---------- assessment ---------- */
var TIPS={"TH:S":"Put the tongue tip lightly between the front teeth and blow steadily; do not pull it back into /s/.",
"TH:T":"Keep the air flowing with the tongue tip at the teeth; do not stop it into /t/.",
"TH:F":"Use the tongue tip at the teeth, not the lower lip, for /θ/.",
"DH:D":"Keep the tongue tip at the teeth with voicing; do not stop /ð/ into /d/.",
"DH:Z":"Bring the tongue tip forward to the teeth for /ð/, rather than making /z/ behind them.",
"IH:IY":"Short /ɪ/ in “ship” sounded long like /iː/ in “sheep”. Relax the lips and keep it brief.",
"IY:IH":"Long /iː/ in “sheep” sounded short like /ɪ/. Spread the lips slightly and hold it longer.",
"AE:EH":"Open the jaw more for /æ/ in “bad” so it does not become /ɛ/ in “bed”.",
"EH:AE":"Keep the jaw a little higher for /ɛ/ in “bed” so it does not become /æ/.",
"UH:UW":"Keep /ʊ/ in “good” short and relaxed, not tight and long like /uː/.",
"UW:UH":"Round the lips and hold /uː/ longer so it does not shorten to /ʊ/.",
"V:W":"Touch the upper teeth to the lower lip for /v/; do not round the lips into /w/.",
"W:V":"Round the lips for /w/ without touching teeth to lip.",
"L:R":"Touch the ridge behind the upper teeth with the tongue tip for /l/.",
"R:L":"Curl or bunch the tongue back without touching the roof for /r/.",
"SH:S":"Round the lips slightly and pull the tongue back for /ʃ/.",
"S:SH":"Keep the lips unrounded and the /s/ hiss sharp and forward.",
"CH:SH":"Start /tʃ/ with a crisp tongue-tip stop before the /ʃ/ release.",
"JH:CH":"Add voicing for /dʒ/ so it does not become /tʃ/.",
"Z:S":"Keep the vocal cords vibrating through /z/.",
"V:F":"Add voicing for /v/ so it does not become /f/."};
function soundCategory(word,pi,phone){var base=word.basePhones[pi],last=pi===word.phones.length-1;
  if(base==="TH"||base==="DH")return"th";
  if(["IH","IY","UH","UW","AE","EH"].indexOf(base)>=0)return"vowel-length";
  if(last&&(base==="S"||base==="Z"))return"s-ending";
  if(last&&(base==="T"||base==="D"))return"ed-ending";
  if(base==="V"||base==="W")return"v-w";
  if(base==="R"||base==="L")return"r-l";
  if(last&&!VOWELS[base])return"final-consonant";
  if(pi>0&&!VOWELS[base]&&!VOWELS[word.basePhones[pi-1]])return"cluster";
  return"other"}
var SOUND_LABELS={"th":"th sound /θ, ð/","vowel-length":"Long vs short vowels",
"final-consonant":"Final consonants","s-ending":"-s endings","ed-ending":"-ed endings",
"cluster":"Consonant clusters","v-w":"v vs w","r-l":"r vs l","word-stress":"Word stress","other":"Other sounds"};
function assessChunk(pcm,text,progress){var words=phonemize(text);
  if(!words.length)throw new Error("There is no passage text to score against.");
  var gained=gainNormalise(pcm),normalised=zNormalise(gained);
  return ensureSessions(progress).then(function(active){
    if(progress)progress({stage:"score",message:"Listening to each sound…"});
    return active.encoder.run({input_values:new ort.Tensor("float32",normalised,[1,normalised.length])})
      .then(function(encoded){
        var logits=encoded.ctc_logits,acoustic=encoded.superb_frames;
        var frames=logits.dims[1],hidden=acoustic.dims[2];
        var logp=logSoftmax(logits.data,frames);
        words=chooseVariants(logp,frames,words);
        var built=buildFeatures(logp,acoustic.data,frames,hidden,words,prosodyFrames(gained,frames));
        var total=built.meta.length;
        return active.scorer.run({
          phone_features:new ort.Tensor("float32",built.features,[1,total,52]),
          phone_embeddings:new ort.Tensor("float32",built.embeddings,[1,total,hidden]),
          phone_ids:new ort.Tensor("int64",built.phoneIds,[1,total])}).then(function(scored){
          var phoneScores=scored.phone_scores.data,utt=scored.utt_scores.data;
          var stressProb=null;
          if(scored.word_stress_logits){stressProb=new Float32Array(total);
            for(var i=0;i<total;i++){var v=Math.max(-20,Math.min(20,scored.word_stress_logits.data[i]));
              stressProb[i]=1/(1+Math.exp(-v))}}
          return{words:words,built:built,phoneScores:phoneScores,utt:utt,frames:frames,
            stressProb:stressProb,logp:logp,durationSec:pcm.length/16000}})})})}
function findSplit(pcm,targetSample){var windowSize=1600,best=targetSample,bestEnergy=Infinity;
  var from=Math.max(windowSize,targetSample-4*16000),to=Math.min(pcm.length-windowSize,targetSample+4*16000);
  for(var centre=from;centre<=to;centre+=800){var energy=0;
    for(var i=centre-windowSize/2;i<centre+windowSize/2;i+=4)energy+=pcm[i]*pcm[i];
    if(energy<bestEnergy){bestEnergy=energy;best=centre}}return best}
function chunkPlan(pcm,text){var words=phonemize(text),duration=pcm.length/16000;
  if(duration<=50||words.length<12)return[{pcm:pcm,text:text,offsetSec:0}];
  var phoneCounts=words.map(function(w){return w.phones.length});
  var totalPhones=phoneCounts.reduce(function(a,b){return a+b},0);
  var chunks=[],wordStart=0,sampleStart=0,phonesBefore=0;
  while(wordStart<words.length){
    var remainingSec=(pcm.length-sampleStart)/16000;
    if(remainingSec<=42){chunks.push({pcm:pcm.slice(sampleStart),offsetSec:sampleStart/16000,
      text:words.slice(wordStart).map(function(w){return w.text}).join(" ")});break}
    var targetPhones=totalPhones*(sampleStart/pcm.length)+totalPhones*(34/duration);
    var wordEnd=wordStart,phones=phonesBefore;
    while(wordEnd<words.length-4&&phones<targetPhones){phones+=phoneCounts[wordEnd];wordEnd++}
    var targetSample=Math.round(pcm.length*phones/totalPhones);
    var split=findSplit(pcm,targetSample);
    chunks.push({pcm:pcm.slice(sampleStart,split),offsetSec:sampleStart/16000,
      text:words.slice(wordStart,wordEnd).map(function(w){return w.text}).join(" ")});
    phonesBefore=phones;wordStart=wordEnd;sampleStart=split}
  return chunks}
function heardPhonemes(logp,frames){var out=[],previous=-1;
  for(var t=0;t<frames;t++){var best=0,bestValue=-Infinity;
    for(var i=0;i<VOCAB;i++){var v=logp[t*VOCAB+i];if(v>bestValue){bestValue=v;best=i}}
    if(best!==previous&&best>=PHONE_OFFSET)out.push(IPA[PHONES[best-PHONE_OFFSET]]);
    previous=best}return out.join(" ")}
function clamp100(v){return Math.max(0,Math.min(100,Math.round(v)))}
/* ---------- calibration A/B (post-processing only) ----------
   The acoustic model, forced alignment and GOP features are identical
   for both variants. A = original scoring, reproduced exactly.
   B = calibrated: (1) a clearly-winning confusable competitor
   (think->sink, sheep->ship ...) caps that sound so one wrong sound
   cannot hide inside a word average; (2) unstressed vowels in short
   function words are pulled part-way toward "understandable" instead
   of being judged like stressed vowels; (3) when the trained scorer
   and the GOP score disagree strongly, GOP gets more weight;
   (4) word score weights the weakest sound more; (5) overall/accuracy
   pass through a monotone calibration curve fitted to the observed
   correct-sample range (native sample readings scored 77-94 under A;
   a correct reading should land in the high 80s/90s, a wrong passage
   stays capped by the mismatch rule). Both A and B overalls are
   computed on every report (shadow scoring) so the two can be
   compared honestly; Settings chooses which one is displayed. */
var calibrationVariant="B";
function setCalibration(v){calibrationVariant=(v==="A"||v==="C")?v:"B";return calibrationVariant}
function getCalibration(){return calibrationVariant}
var CONFUSABLE={"TH:S":1,"TH:T":1,"TH:F":1,"DH:D":1,"DH:Z":1,"IH:IY":1,"IY:IH":1,
 "AE:EH":1,"EH:AE":1,"UH:UW":1,"UW:UH":1,"V:W":1,"W:V":1,"L:R":1,"R:L":1,
 "SH:S":1,"S:SH":1,"CH:SH":1,"JH:CH":1,"Z:S":1,"S:Z":1,"V:F":1,"F:V":1,
 "NG:N":1,"N:NG":1,"EH:IH":1,"IH:EH":1,"AO:OW":1,"OW:AO":1};
var FUNCTION_WORDS={the:1,a:1,an:1,and:1,or:1,but:1,of:1,to:1,in:1,on:1,at:1,
 for:1,with:1,as:1,by:1,is:1,are:1,was:1,were:1,be:1,it:1,its:1,this:1,that:1,
 i:1,you:1,he:1,she:1,we:1,they:1,my:1,his:1,her:1,our:1,their:1,from:1,have:1,has:1};
function calibrateCurve(x,exp){x=Math.max(0,Math.min(100,x));
  return clamp100(100*(1-Math.pow(1-x/100,exp)))}
function phoneScoreB(word,pi,meta,scorerScore,scoreA){
  var b=scoreA;
  if(Math.abs(scorerScore-meta.zsScore)>0.9)
    b=Math.max(0,Math.min(2,0.4*scorerScore+0.6*meta.zsScore));
  if(meta.isDeleted&&meta.gopAf<-1)
    b=Math.min(b,Math.max(0,Math.min(0.85,0.25*b+0.75*meta.zsScore)));
  var base=word.basePhones[pi];
  if(CONFUSABLE[base+":"+meta.competingPhone]&&meta.lpm<-0.8)
    b=Math.min(b,meta.lpm<-2?0.8:1.1);
  if(FUNCTION_WORDS[String(word.text||"").toLowerCase()]&&!word.stress[pi]
     &&VOWELS[base]&&b<1.6&&!meta.isDeleted)
    b=b+(1.6-b)*0.35;
  return Math.max(0,Math.min(2,b))}

/* Calibration C (candidate, shadow): B's ideas with smoother edges.
   (1) Confusable-competitor cap is a sigmoid of the log-prob margin
   instead of a hard step, so borderline sounds are judged in
   proportion to the evidence; (2) scorer/GOP disagreement blends
   continuously; (3) deletions penalised in proportion to GOP;
   (4) word score = 0.6 mean + 0.4 weakest; (5) overall blends word
   mean with accuracy and is completeness-aware, gentler curve.
   A and B formulas are untouched; mismatch cap applies to all. */
function phoneScoreC(word,pi,meta,scorerScore,scoreA){
  var disagree=Math.min(1,Math.abs(scorerScore-meta.zsScore)/1.6);
  var c=(1-0.35*disagree)*scorerScore+0.35*disagree*meta.zsScore;
  c=Math.max(0,Math.min(2,0.55*c+0.45*meta.zsScore));
  if(meta.isDeleted&&meta.gopAf<-0.6){
    var sev=Math.min(1,(-meta.gopAf-0.6)/2.2);
    c=Math.min(c,Math.max(0,Math.min(1.05,0.3*c+0.7*meta.zsScore))*(1-0.35*sev));}
  var base=word.basePhones[pi];
  if(CONFUSABLE[base+":"+meta.competingPhone]){
    var k=1/(1+Math.exp(-(meta.lpm+1.1)*1.8)); /* 0=competitor wins big */
    var cap=0.62+0.95*k;
    if(c>cap)c=cap+(c-cap)*0.18;}
  if(FUNCTION_WORDS[String(word.text||"").toLowerCase()]&&!word.stress[pi]
     &&VOWELS[base]&&c<1.6&&!meta.isDeleted)
    c=c+(1.6-c)*0.3;
  return Math.max(0,Math.min(2,c))}
function trimSilence(pcm){
  /* Energy VAD: drop long leading/trailing silence (and the alignment
     confusion it causes) before scoring. Keeps 200 ms of padding.
     Returns {pcm,startSample}; never trims below 0.5 s of audio. */
  var frame=320,frames=Math.floor(pcm.length/frame);
  if(frames<25)return{pcm:pcm,startSample:0};
  var peak=0,i;for(i=0;i<pcm.length;i++)peak=Math.max(peak,Math.abs(pcm[i]));
  var thresh=Math.max(0.004,peak*0.035),first=-1,last=-1;
  for(var f=0;f<frames;f++){var sum=0;
    for(i=f*frame;i<(f+1)*frame;i++)sum+=pcm[i]*pcm[i];
    if(Math.sqrt(sum/frame)>thresh){if(first<0)first=f;last=f}}
  if(first<0)return{pcm:pcm,startSample:0};
  var start=Math.max(0,first*frame-3200);
  var end=Math.min(pcm.length,(last+1)*frame+3200);
  if(end-start<8000||(start===0&&end===pcm.length))
    return{pcm:pcm,startSample:0};
  return{pcm:pcm.slice(start,end),startSample:start}}

function buildReport(chunks,durationSec){var words=[],soundAgg={},problemWords=[];
  var phoneTotal=0,phoneScoreSum=0,phoneScoreSumA=0,phoneScoreSumB=0,phoneScoreSumC=0,deleted=0,fullLL=0,frames=0;
  var wordScoresA=[],wordScoresB=[],wordScoresC=[];
  var uttSums=[0,0,0,0,0],uttWeight=0,transcriptParts=[];
  chunks.forEach(function(chunk){var built=chunk.built,cursor=0;
    frames+=chunk.frames;fullLL+=built.fullLL;
    var weight=Math.max(1,built.meta.length);uttWeight+=weight;
    for(var u=0;u<5;u++)uttSums[u]+=(chunk.utt[u]||0)*weight;
    transcriptParts.push(heardPhonemes(chunk.logp,chunk.frames));
    chunk.words.forEach(function(word,wi){var phones=[],scores=[],scoresA=[],scoresB=[],scoresC=[];
      word.phones.forEach(function(phone,pi){var k=cursor++,meta=built.meta[k];
        var scorerScore=Math.max(0,Math.min(2,chunk.phoneScores[k]||0));
        var scoreA=Math.max(0,Math.min(2,0.55*scorerScore+0.45*meta.zsScore));
        if(meta.isDeleted&&meta.gopAf<-1)
          scoreA=Math.min(scoreA,Math.max(0,Math.min(0.85,0.25*scoreA+0.75*meta.zsScore)));
        var scoreB=phoneScoreB(word,pi,meta,scorerScore,scoreA);
        var scoreC=phoneScoreC(word,pi,meta,scorerScore,scoreA);
        var finalScore=calibrationVariant==="A"?scoreA:calibrationVariant==="C"?scoreC:scoreB;
        scores.push(finalScore);scoresA.push(scoreA);scoresB.push(scoreB);scoresC.push(scoreC);
        phoneScoreSumA+=scoreA;phoneScoreSumB+=scoreB;phoneScoreSumC+=scoreC;
        var score100=clamp100(finalScore/2*100);
        phoneTotal++;phoneScoreSum+=finalScore;if(meta.isDeleted)deleted++;
        var category=soundCategory(word,pi,phone);
        if(!soundAgg[category])soundAgg[category]={key:category,sound:category,
          label:SOUND_LABELS[category],attempts:0,weak:0,scoreSum:0};
        soundAgg[category].attempts++;soundAgg[category].scoreSum+=score100;
        if(finalScore<1.35)soundAgg[category].weak++;
        phones.push({phone:phone,base:word.basePhones[pi],ipa:phoneIpa(phone),score:score100,
          band:score100>=80?"accurate":score100>=55?"amber":"red",
          competing:meta.competingPhone,competingIpa:meta.competingPhone==="<del>"?"∅":IPA[meta.competingPhone],
          deleted:meta.isDeleted,gopAf:Math.round(meta.gopAf*1000)/1000,
          startMs:Math.round(((chunk.offsetSec||0)*1000)+meta.startMs),endMs:Math.round(((chunk.offsetSec||0)*1000)+meta.endMs),category:category})});
      var mean=scores.reduce(function(a,b){return a+b},0)/Math.max(1,scores.length);
      var min=Math.min.apply(null,scores.length?scores:[0]);
      var meanA=scoresA.reduce(function(a,b){return a+b},0)/Math.max(1,scoresA.length);
      var minA=Math.min.apply(null,scoresA.length?scoresA:[0]);
      var meanB=scoresB.reduce(function(a,b){return a+b},0)/Math.max(1,scoresB.length);
      var minB=Math.min.apply(null,scoresB.length?scoresB:[0]);
      var meanC=scoresC.reduce(function(a,b){return a+b},0)/Math.max(1,scoresC.length);
      var minC=Math.min.apply(null,scoresC.length?scoresC:[0]);
      wordScoresA.push(clamp100((0.75*meanA+0.25*minA)/2*100));
      wordScoresB.push(clamp100((0.65*meanB+0.35*minB)/2*100));
      wordScoresC.push(clamp100((0.6*meanC+0.4*minC)/2*100));
      var wordScore=calibrationVariant==="A"?wordScoresA[wordScoresA.length-1]
        :calibrationVariant==="C"?wordScoresC[wordScoresC.length-1]
        :wordScoresB[wordScoresB.length-1];
      var worst=phones.slice().sort(function(a,b){return a.score-b.score})[0];
      var diagnosis=null;
      if(worst&&worst.score<80){var key=worst.base+":"+worst.competing;
        var message=worst.deleted
          ?"The /"+worst.ipa+"/ in “"+word.text+"” was dropped or too weak to hear. Finish the sound clearly."
          :(TIPS[key]||("The /"+worst.ipa+"/ in “"+word.text+"” sounded closer to /"+worst.competingIpa+"/. Slow down and isolate that sound."));
        diagnosis={sound:worst.category,message:message}}
      var stressOk=true,stressChecked=false,stressMarginOut=null;
      if(word.syllables>=2&&wordScore>=45
        &&!FUNCTION_WORDS[String(word.text||"").toLowerCase()]
        &&word.stress.some(function(s,pi){return s===1&&phones[pi]&&!phones[pi].deleted})
        &&word.stress.some(function(s,pi){return s===0&&phones[pi]&&!phones[pi].deleted})){
        var margin=built.stressMargin[wi];
        stressMarginOut=Math.round(margin*100)/100;
        var indexes=built.wordPhoneIndexes[wi],stressMean=null;
        if(chunk.stressProb&&indexes.length){
          var sIdx=indexes.filter(function(k,pi){
            return word.stress[pi]===1&&VOWELS[word.basePhones[pi]]});
          if(sIdx.length)stressMean=sIdx.reduce(function(n,k){
            return n+chunk.stressProb[k]},0)/sIdx.length}
        /* stress-calibration-v2: flag only a clear reversal -- another
           syllable clearly more prominent than the primary-stressed one.
           The old rule flagged margin<0.45 (or model mean<0.45), which
           normal connected speech rarely reaches, so almost every long
           word was called a stress error. Flat/equal stress is fine,
           and the model alone never flags a word. */
        stressChecked=true;
        stressOk=!(margin<-0.45
          ||(margin<-0.20&&stressMean!=null&&stressMean<0.40));
        if(!soundAgg["word-stress"])soundAgg["word-stress"]={key:"word-stress",
          sound:"word-stress",label:SOUND_LABELS["word-stress"],attempts:0,weak:0,scoreSum:0};
        soundAgg["word-stress"].attempts++;
        soundAgg["word-stress"].scoreSum+=stressOk?85:50;
        if(!stressOk){soundAgg["word-stress"].weak++;
          if(!diagnosis)diagnosis={sound:"word-stress",
            message:"The stress in “"+word.text+"” ("+word.ipa+") sounded like it fell on another syllable. Make the ˈ syllable a little louder, higher and longer."}}}
      var band=wordScore>=80?"accurate":wordScore>=50?"amber":"red";
      if(band!=="accurate")problemWords.push(word.text.toLowerCase());
      words.push({expected:word.text.toLowerCase(),display:word.text,
        heard:worst&&worst.score<80?(worst.deleted?"missing /"+worst.ipa+"/":"/"+worst.competingIpa+"/"):"",
        status:band==="accurate"?"correct":band==="amber"?"misread":"missed",band:band,
        score:wordScore,confidence:null,competitor:null,ipa:"/"+word.ipa+"/",risks:[],
        phoneme:worst?worst.ipa:null,phonemes:phones,diagnosis:diagnosis,stressOk:stressOk,stressChecked:stressChecked,stressMargin:stressMarginOut,
        startMs:phones.length?phones[0].startMs:null,
        endMs:phones.length?phones[phones.length-1].endMs:null})})});
  var utt=uttSums.map(function(v){return uttWeight?v/uttWeight:0});
  var phoneMean100=phoneTotal?phoneScoreSum/phoneTotal/2*100:0;
  var wordMean=words.length?words.reduce(function(n,w){return n+w.score},0)/words.length:0;
  var completeness=phoneTotal?clamp100((phoneTotal-deleted)/phoneTotal*100):0;
  var accuracyA=clamp100(0.7*(phoneTotal?phoneScoreSumA/phoneTotal/2*100:0)
    +0.3*Math.max(0,Math.min(10,utt[0]))*10);
  var accuracyB=calibrateCurve(clamp100(0.7*(phoneTotal?phoneScoreSumB/phoneTotal/2*100:0)
    +0.3*Math.max(0,Math.min(10,utt[0]))*10),1.15);
  var accuracyC=calibrateCurve(clamp100(0.65*(phoneTotal?phoneScoreSumC/phoneTotal/2*100:0)
    +0.35*Math.max(0,Math.min(10,utt[0]))*10),1.12);
  var accuracy=calibrationVariant==="A"?accuracyA:calibrationVariant==="C"?accuracyC:accuracyB;
  var fluency=clamp100(Math.max(0,Math.min(10,utt[1]))*10);
  var prosody=clamp100(Math.max(0,Math.min(10,utt[2]))*10);
  var wordMeanA=wordScoresA.length?wordScoresA.reduce(function(n,w){return n+w},0)/wordScoresA.length:0;
  var wordMeanB=wordScoresB.length?wordScoresB.reduce(function(n,w){return n+w},0)/wordScoresB.length:0;
  var overallA=clamp100(0.65*wordMeanA+0.35*Math.max(0,Math.min(10,utt[3]))*10);
  var overallB=calibrateCurve(clamp100(0.65*wordMeanB+0.35*Math.max(0,Math.min(10,utt[3]))*10),1.25);
  var wordMeanC=wordScoresC.length?wordScoresC.reduce(function(n,w){return n+w},0)/wordScoresC.length:0;
  var overallC=calibrateCurve(clamp100(0.55*wordMeanC+0.2*accuracyC
    +0.25*Math.max(0,Math.min(10,utt[3]))*10),1.18);
  if(completeness<85)overallC=clamp100(overallC*(0.82+0.18*completeness/85));
  var llPerFrame=frames?fullLL/frames:0;
  var mismatch=completeness<60||llPerFrame<-0.55;
  if(mismatch){overallA=Math.min(overallA,45);overallB=Math.min(overallB,45);overallC=Math.min(overallC,45)}
  var overall=calibrationVariant==="A"?overallA:calibrationVariant==="C"?overallC:overallB;
  /* sonoro-score-aggregation-v1: consistency guard -- the headline
     cannot sit far from the word/phone scores actually shown (the
     utterance scorer alone used to drag it there). Shadow A/B/C
     values above are untouched; mismatch cap re-applied after. */
  if(words.length)overall=clamp100(Math.max(wordMean-20,Math.min(wordMean+20,overall)));
  if(phoneTotal)accuracy=clamp100(Math.max(phoneMean100-20,Math.min(phoneMean100+20,accuracy)));
  if(mismatch)overall=Math.min(overall,45);
  var soundScores=Object.keys(soundAgg).map(function(key){var s=soundAgg[key];
    return{key:s.key,sound:s.sound,label:s.label,attempts:s.attempts,weak:s.weak,
      score:clamp100(s.scoreSum/Math.max(1,s.attempts))}})
    .filter(function(s){return s.attempts>=2||s.weak>0})
    .sort(function(a,b){return a.score-b.score});
  var uniqueProblems=[];problemWords.forEach(function(w){
    if(uniqueProblems.indexOf(w)<0)uniqueProblems.push(w)});
  return{words:words,extra:[],alignment:null,matchRatio:completeness/100,mismatch:mismatch,
    accuracy:accuracy,fluency:fluency,prosody:prosody,completeness:completeness,overall:overall,
    wpm:durationSec>0?Math.round(words.length/(durationSec/60)):0,durationSec:Math.round(durationSec),
    accurateCount:words.filter(function(w){return w.band==="accurate"}).length,
    amberCount:words.filter(function(w){return w.band==="amber"}).length,
    redCount:words.filter(function(w){return w.band==="red"}).length,
    problemWords:uniqueProblems,soundScores:soundScores,prosodyNotes:[],
    confidenceAvailable:false,transcript:transcriptParts.join("  "),
    phoneCount:phoneTotal,deletedPhones:deleted,logLikPerFrame:Math.round(llPerFrame*1000)/1000,
    calibration:{variant:calibrationVariant,overallA:overallA,overallB:overallB,overallC:overallC,accuracyA:accuracyA,accuracyB:accuracyB,accuracyC:accuracyC},
    method:"phoneme",
    methodNote:"True phoneme scoring on this device: a "+((sessions&&sessions.modelName)||"HuBERT")+" acoustic model heard the recording as sounds, forced-aligned them to the passage, and scored every phoneme with GOP plus a trained pronunciation scorer. Audio was not uploaded."}}
function assessPcm(pcm,text,progress){
  if(!pcm||pcm.length<8000)throw new Error("The recording is too short to score. Read the whole passage, then stop.");
  var peak=0;for(var i=0;i<pcm.length;i++)peak=Math.max(peak,Math.abs(pcm[i]));
  if(peak<0.003)throw new Error("The recording is silent or nearly silent, so nothing was scored.");
  var trimmed=trimSilence(pcm),trimOffsetSec=trimmed.startSample/16000;
  var plan=chunkPlan(trimmed.pcm,text),results=[],chain=Promise.resolve();
  plan.forEach(function(chunk,index){chain=chain.then(function(){
    if(progress)progress({stage:"score",message:plan.length>1
      ?"Scoring part "+(index+1)+" of "+plan.length+"…":"Listening to each sound…"});
    return assessChunk(chunk.pcm,chunk.text,progress).then(function(result){result.offsetSec=trimOffsetSec+(chunk.offsetSec||0);results.push(result)})})});
  return chain.then(function(){var report=buildReport(results,trimmed.pcm.length/16000);report.trimmedSec=Math.round((pcm.length-trimmed.pcm.length)/16000*10)/10;report.originalDurationSec=Math.round(pcm.length/16000);return report})}
function assessBlob(blob,text,progress){return decodeAudioBlob(blob).then(function(pcm){
  return assessPcm(pcm,text,progress)})}
window.PhonemeEngine={assessBlob:assessBlob,assessPcm:assessPcm,prepare:ensureSessions,
  setAssetBase:setAssetBase,phonemize:phonemize,manifest:HUBERT_MANIFEST,fallbackManifest:MANIFEST,
  setCalibration:setCalibration,getCalibration:getCalibration,
  _calibrationTest:{calibrateCurve:calibrateCurve,trimSilence:trimSilence,
    phoneScoreB:phoneScoreB,phoneScoreC:phoneScoreC}};
})();
