import type { ResortContent } from "./types";

const wiki = (page: string): string => `https://it.wikipedia.org/wiki/${page}`;

/**
 * Testi editoriali dei comprensori. Ogni fatto viene dalle pagine in `sources`;
 * km, quote e numero di impianti seguono invece `resorts.ts`.
 */
export const resortContent: Record<string, ResortContent> = {
  "piani-di-bobbio": {
    kicker: "Valsassina e Valtorta",
    manifesto: "Dalla cabinovia si scende in due valli",
    aboutTitle: "Un altopiano a cavallo fra Lecco e Bergamo",
    about: [
      "Da Barzio la cabinovia sale ai Piani di Bobbio, una conca di pascoli sotto le torri dei Campelli. Dall'altra parte del crinale c'è Valtorta, in provincia di Bergamo: le due stazioni sono collegate sci ai piedi dalla fine degli anni Ottanta e contano insieme 35 km di piste.",
      "Le discese vanno dai 1.340 metri della partenza di Valtorta ai 1.950 dello Zucco Orscellera. Quindici chilometri sono facili, gli altri venti si dividono fra rosse e nere. Accanto ci sono lo snowpark, due anelli di fondo e un'area per bob e slittini con i suoi tappeti.",
    ],
    stories: [
      {
        title: "Il fondo arrivò per primo",
        text: "Nel 1920 questi pascoli ospitarono i campionati italiani di sci nordico, con gare di fondo, salto e combinata. I primi impianti di risalita sarebbero arrivati una trentina d'anni più tardi, negli anni Cinquanta.",
      },
      {
        title: "Mezzo secolo di monoposto",
        text: "La vecchia seggiovia Orscellera, a un solo posto, girava dal 1961. È andata in pensione con la stagione 2014-15, quando una quadriposto ha preso il suo posto verso lo Zucco Orscellera, il punto sciabile più alto del comprensorio.",
      },
      {
        title: "Le pareti dei Campelli",
        text: "Sopra le piste si alza il gruppo dei Campelli, pareti verticali che d'estate richiamano arrampicatori e appassionati di vie ferrate. Lo Zucco Campelli tocca i 2.160 metri, duecento più dell'impianto più alto.",
      },
      {
        title: "Un santuario per le funivie",
        text: "Ai Piani c'è un santuario intitolato alla Regina dei Monti e delle Funivie. È un titolo insolito, che tiene insieme la devozione di montagna e il mestiere di chi ogni mattina mette in moto i cavi.",
      },
    ],
    sources: [
      wiki("Piani_di_Bobbio"),
      "https://pianidibobbio.com/it/ski-area/mappa/bobbio-valtorta",
      "https://pianidibobbio.com/images/Mappa_Bobbio_2022_definitivo.pdf",
    ],
  },
  "foppolo-carona": {
    kicker: "Alta Val Brembana",
    manifesto: "Dove finisce la strada della Val Brembana",
    aboutTitle: "Due paesi sotto lo stesso nome",
    about: [
      "Foppolo è il comune più alto della provincia di Bergamo, a circa 58 km dal capoluogo, e la strada si ferma qui. Con la vicina Carona forma Belmont, il nome scelto per riunire i due versanti sotto una sola gestione e un solo skipass a partire dalla stagione 2026/27.",
      "Si scia fra 1.636 e 2.170 metri, su 19 km dove prevalgono le rosse. La Conca Nevosa è l'impianto più lungo, 1.731 metri di linea fino al punto più alto; dal lato di Carona si sale con l'Alpe Soliva. In località Convento c'è un anello di fondo di circa 3 km.",
    ],
    stories: [
      {
        title: "La strada del 1934",
        text: "Fino al 1934 a Foppolo si arrivava solo per mulattiere. La carrozzabile aperta quell'anno mise fine all'isolamento di un paese che ancora oggi conta poco più di centocinquanta abitanti, e aprì la via agli sciatori.",
      },
      {
        title: "Montebello in quattro minuti",
        text: "La nuova seggiovia ad ammorsamento automatico Montebello porta da 1.743 a 2.083 metri in 4 minuti e 14 secondi, lungo 1.301 metri di linea. Sono 340 metri di dislivello, giusto il tempo di sistemarsi i guanti.",
      },
      {
        title: "Cappelletta o Terre Rosse",
        text: "La Cappelletta scende da Valgussera a Carisole, cioè dal lato di Foppolo a quello di Carona, ed è classificata nera. Chi cerca un terreno più morbido trova le Terre Rosse, due chilometri di pista rossa.",
      },
      {
        title: "Trincee al Passo Dordona",
        text: "Al Passo Dordona, sopra Foppolo, durante la Prima guerra mondiale furono scavate trincee di seconda linea. Erano una difesa arretrata, pronta nel caso avesse ceduto il fronte, che correva più lontano e più in alto.",
      },
    ],
    sources: [
      wiki("Foppolo"),
      "https://belmont-alpidibergamo.it/skiarea",
      "https://www.dovesciare.it/localita/foppolo",
    ],
  },
  madesimo: {
    kicker: "Valle Spluga",
    manifesto: "Sotto il Groppera comincia il Canalone",
    aboutTitle: "Fino al 1983 si chiamava Isolato",
    about: [
      "Il comune prese il nome di Madesimo soltanto nel 1983: prima era Isolato, parola che diceva già molto della sua posizione in cima alla Valle Spluga. Ne fanno parte Pianazzo, Isola e Montespluga, quest'ultima a 1.908 metri. È il comune italiano più distante dal mare.",
      "Sulla carta la skiarea misura 36 km e tocca i 2.948 metri del Pizzo Groppera. Le rosse sono poco più della metà. Dall'altra parte della cresta si apre la Val di Lei, mentre verso Campodolcino il dislivello è coperto da una funicolare che viaggia tutta sottoterra.",
    ],
    stories: [
      {
        title: "Buzzati e il Canalone",
        text: "Fuoripista per esperti, non protetto dalle valanghe: il Canalone cala dal Pizzo Groppera per circa due chilometri e mezzo. Dino Buzzati ne scrisse con ammirazione, ma a Madesimo si racconta che, invitato a inaugurarlo, non riuscì a finire la discesa di prova.",
      },
      {
        title: "Un treno dentro la montagna",
        text: "Dal 21 dicembre 1996 Campodolcino e Motta sono unite dallo Sky Express, funicolare di 1,4 km scavata interamente in galleria, la prima di questo tipo in Italia. Parte da 1.082 metri, arriva a 1.721 e corre a dieci metri al secondo.",
      },
      {
        title: "Carducci e la cascata",
        text: "A Pianazzo una cascata precipita per circa 160 metri. Giosuè Carducci conosceva bene la zona: veniva a Madesimo in villeggiatura, molto prima che qualcuno pensasse di costruirci una seggiovia.",
      },
      {
        title: "Colò, Adorni e Bernard",
        text: "Zeno Colò si allenava su queste pendenze, e il paese ha ospitato gare di Coppa Europa. D'estate sono arrivati anche i ciclisti: il Giro d'Italia si è fermato qui nel 1965, con la vittoria di Adorni, e nel 1987, con quella di Bernard.",
      },
    ],
    sources: [
      wiki("Madesimo"),
      wiki("Canalone_(pista_sciistica)"),
      "https://www.skiareavalchiavenna.it/impianti/",
      "https://www.madesimo.eu/it/esperienze/funicolare-sky-express/",
      "https://viaggi.corriere.it/eventi/oriani-madesimo/",
    ],
  },
  valmalenco: {
    kicker: "Chiesa in Valmalenco",
    manifesto: "Mille metri in una sola campata",
    aboutTitle: "Si parte in funivia, si scia sopra il paese",
    about: [
      "Da Chiesa in Valmalenco la Snow Eagle sale all'Alpe Palù senza piloni intermedi: mille metri di dislivello in un'unica campata, con cabine da 160 persone. In cima comincia un comprensorio di 21,3 km, per più della metà rosso, che si spinge fino a 2.353 metri.",
      "Il lago Palù, a 1.925 metri fra le pinete, è uno dei più grandi della valle. Intorno corrono tracciati molto diversi fra loro: la Barchi, blu e lunghissima, la Bocchel del Torno, rossa di 1.600 metri, e due nere impegnative, la Thoeni e la Nana.",
    ],
    stories: [
      {
        title: "Testa a testa sulle gobbe",
        text: "Dal 2008 Valmalenco ha ospitato oltre quaranta competizioni FIS. Lo snowboard cross di Coppa del mondo è passato nel 2012 e nel 2021; poi sono arrivati i dual moguls, la sfida a due sulle gobbe, nel 2022, 2023 e 2024.",
      },
      {
        title: "Quattro chilometri di blu",
        text: "La Barchi perde 620 metri di quota in quattro chilometri e resta blu dall'inizio alla fine. È una discesa lunga anche per chi ha imparato da poco a curvare e vuole uscire dal campo scuola.",
      },
      {
        title: "La Thoeni, senza sconti",
        text: "Alla nera Thoeni bastano 1.665 metri per scendere di 480: quasi un metro ogni tre e mezzo. La Nana, dal Sasso Alto al Palù, è appena più lunga ma concede qualcosa in più, con 320 metri di dislivello.",
      },
      {
        title: "Otto giorni attorno alla valle",
        text: "L'Alta via della Valmalenco percorre la valle in otto giorni, attorno al Monte Disgrazia, al Bernina e al Pizzo Scalino. È il modo più lento per capire quanto è grande l'anfiteatro in cui d'inverno si scia.",
      },
    ],
    sources: [
      "https://valmalencoskiresort.com/sciare/piste-impianti-valmalenco/",
      "https://valmalencoskiresort.com/en/skiing/moguls-championships/",
      "https://www.fisi.org/impianti/valmalenco/",
      wiki("Chiesa_in_Valmalenco"),
      wiki("Lago_Pal%C3%B9"),
    ],
  },
  livigno: {
    kicker: "Piccolo Tibet",
    manifesto: "Due versanti, un altopiano a 1.816 metri",
    aboutTitle: "Centoquindici chilometri fra Mottolino e Carosello",
    about: [
      "Il primo documento che nomina Livigno è del 1187; il soprannome di piccolo Tibet arriva invece da un libro di Alfredo Martinelli del 1967. In mezzo ci sono secoli di isolamento su un altopiano a 1.816 metri, e un regime extradoganale che dura ancora.",
      "Si scia su due lati che non si toccano: Mottolino da una parte, Carosello 3000 dall'altra, con il paese nel mezzo. In tutto sono 115 km fino a 2.798 metri, più di ogni altro comprensorio di questa mappa. Oltre la metà sono piste rosse.",
    ],
    stories: [
      {
        title: "Ventisei titoli olimpici",
        text: "A febbraio 2026 Livigno ha assegnato ventisei titoli olimpici. Allo Snow Park halfpipe, slopestyle, big air e gare di cross finivano tutti nello stesso traguardo; gobbe e salti si sono disputati al Carosello 3000.",
      },
      {
        title: "Il debutto dei dual moguls",
        text: "Due atleti affiancati fra gobbe e salti: i dual moguls sono entrati ai Giochi proprio qui, su un tracciato di 225 metri con una pendenza media del 28%, in un impianto costruito nel 2024.",
      },
      {
        title: "La neve che passa l'estate",
        text: "Una parte della neve d'inverno viene conservata per tutta l'estate e riusata quando torna il freddo. A dicembre si corre la Sgambeda, e nel gennaio 2023 è arrivata a Livigno la prima Coppa del mondo di sci di fondo.",
      },
      {
        title: "Un palio ad agosto",
        text: "Le contrade di Livigno si sfidano dal 1980 in una gara notturna. Dal 2015 il Palio si tiene a fine agosto: le vie del centro vengono coperte di neve apposta, in piena stagione estiva.",
      },
    ],
    sources: [
      wiki("Livigno"),
      "https://milanocortina2026.coni.it/it/gare/impianti/impianto/73%3ALivigno_Snow_Park.html",
      "https://milanocortina2026.coni.it/en/schedule/venues/impianto/74:Livigno_Aerials_%26_Moguls_Park.html",
      "https://www.livigno.eu/en/faq-olimpiadi-milano-cortina-2026",
    ],
  },
  bormio: {
    kicker: "Pista Stelvio",
    manifesto: "Dai tremila metri fino alle terme",
    aboutTitle: "Un dislivello di 1.800 metri, tutto sciabile",
    about: [
      "Dai 3.017 metri di Cima Bianca si può scendere fino al paese senza togliere gli sci: 8,5 km di discesa e oltre 1.800 metri di dislivello, che la società degli impianti indica come il più grande d'Italia. Il comprensorio conta 50 km di piste.",
      "Alla parte alta si arriva in funivia da Bormio 2000. Più in basso parte la Stelvio, la pista che ha portato al paese i Mondiali del 1985 e del 2005 e le gare olimpiche del 2026. Per chi comincia ci sono tre campi scuola e 16 km di blu.",
    ],
    stories: [
      {
        title: "Disegnata per un Mondiale",
        text: "Oreste Peccedi e Aldo Anzi tracciarono la Stelvio in vista dei Mondiali del 1985. Parte a 2.255 metri e ne perde quasi mille in poco più di tre chilometri; nel punto più ripido la pendenza arriva al 63%.",
      },
      {
        title: "Il salto di San Pietro",
        text: "I passaggi hanno nomi che i discesisti conoscono a memoria: Rocca, Canalino Sertorelli, Carcentina, Pian dell'Orso. Al salto di San Pietro si superano i 140 km/h e si resta in aria per più di quaranta metri.",
      },
      {
        title: "Dominik Paris, sette volte",
        text: "Sulla Stelvio Dominik Paris ha vinto sette gare di Coppa del mondo, sei delle quali in discesa libera. Il circuito passa di qui dal 1993 e vi ha chiuso la stagione tre volte: 1995, 2000 e 2008.",
      },
      {
        title: "I Giochi di febbraio",
        text: "Nel 2026 tutte le gare olimpiche maschili di sci alpino si sono corse a Bormio, e Franjo von Allmen ne è uscito con tre ori. Dal 19 al 21 febbraio lo sci alpinismo ha poi esordito ai Giochi.",
      },
      {
        title: "L'acqua calda di Cassiodoro",
        text: "Già nel VI secolo Cassiodoro citava queste acque, consigliate al conte Vinusiado contro la gotta. Le sorgenti alimentano i Bagni Vecchi e i Bagni Nuovi, e forse anche il nome del paese, che verrebbe da una parola per fonte calda.",
      },
    ],
    sources: [
      wiki("Pista_Stelvio"),
      wiki("Bormio"),
      "https://www.bormioski.eu/en/info-lifts-and-slopes/",
      "https://www.bormio.eu/en/activities-and-attractions/ski-winter-outdoor/ski-area/bormio",
    ],
  },
  "santa-caterina": {
    kicker: "Parco dello Stelvio",
    manifesto: "La pista di Deborah Compagnoni",
    aboutTitle: "Tredici chilometri oltre Bormio, sotto il Gavia",
    about: [
      "Santa Caterina Valfurva sta tredici chilometri dopo Bormio, dentro il Parco nazionale dello Stelvio e sotto il Passo Gavia. Le piste occupano il versante del Monte Sobretta e arrivano a 2.880 metri, con 1.158 metri fra la quota più bassa e la più alta.",
      "Dei 20,5 km totali quindici e mezzo sono rossi. La cabinovia passa da Plaghera e prosegue verso la Valle dell'Alpe, oltre i 2.700 metri: da quella parte partono la Vallalpe, la Dell'Alpe, lunga quasi tre chilometri, e la nera Adler.",
    ],
    stories: [
      {
        title: "Una pista, una campionessa",
        text: "Costruita per i Mondiali del 2005, la pista è dedicata alla campionessa di casa, tre volte oro olimpico. Dai 2.750 metri del Sobretta scende per 3.699 metri, con un tratto che arriva intorno al 75% di pendenza.",
      },
      {
        title: "Crap dei Ricc",
        text: "La partenza della Compagnoni si chiama Crap dei Ricc. È dialetto: crap è la roccia, Ricc il soprannome di una famiglia. Conviene farselo dire da qualcuno del posto, almeno per sentirne la pronuncia.",
      },
      {
        title: "Quando le gare traslocano",
        text: "Nel 2014 la discesa maschile di Coppa del mondo si spostò qui da Bormio. Nel 2019 toccò ai Deaflympics, i Giochi degli atleti sordi, e il 5 e 7 dicembre 2020 a due slalom giganti di Coppa.",
      },
      {
        title: "L'acqua forte",
        text: "Nel 1698 Baldassarre Bellotti scoprì una sorgente ferruginosa, chiamata acqua forte. Portò i primi villeggianti, un albergo nel 1836 e uno stabilimento di bagni nel 1907. Poi la sorgente andò perduta; le montagne no.",
      },
    ],
    sources: [
      wiki("Santa_Caterina_Valfurva"),
      wiki("Deborah_Compagnoni_(pista_sciistica)"),
      "https://www.bormio.eu/it/servizi/pista-deborah-compagnoni",
      "https://www.santacaterinaimpianti.it/piste/",
      "https://www.neveitalia.it/ski/santacaterinavalfurva/",
    ],
  },
  "ponte-di-legno-tonale": {
    kicker: "Adamello e Presena",
    manifesto: "Dal ghiacciaio al paese in undici chilometri",
    aboutTitle: "Un passo di confine diventato stazione",
    about: [
      "Cento chilometri di piste uniscono Ponte di Legno, Temù, il Passo del Tonale e il ghiacciaio Presena, fra Lombardia e Trentino. Dal 2006 una cabinovia collega il paese al passo, e dai tremila metri del ghiacciaio la discesa più lunga arriva a Ponte di Legno.",
      "Lo sci è arrivato presto: lo portarono fra il 1909 e il 1911 gli emigranti di ritorno dalla Svizzera. Nel febbraio 1912 il paese organizzò una Settimana d'Inverno e il Touring Club lo riconobbe come prima stazione invernale italiana. Le piste sono 46, in prevalenza rosse.",
    ],
    stories: [
      {
        title: "La Paradiso, nera dal 1963",
        text: "Da 2.585 metri la Paradiso scende verso il Tonale per tre chilometri e oltre settecento metri di dislivello, con punte del 45%. È aperta dal 1963 e resta la discesa con cui misurarsi da queste parti.",
      },
      {
        title: "Teli sul ghiacciaio",
        text: "Dal 2008, fra giugno e settembre, parte del Presena viene coperta con teli geotessili. Uno studio dell'Università di Milano ha misurato una fusione ridotta di circa la metà. Lo sci estivo, cominciato nel 1969, non si pratica più.",
      },
      {
        title: "Il fronte passava di qua",
        text: "Fino al 1918 il Tonale segnava il confine con l'Austria-Ungheria, e la Guerra bianca si combatté su queste creste. Al passo un sacrario del 1924 custodisce oltre ottocento caduti; a Temù c'è un museo dedicato a quel fronte.",
      },
    ],
    sources: [
      "https://www.pontedilegnotonale.com/it/destinazione/ghiacciaio-presena/",
      "https://www.pontedilegnotonale.com/it/cosa-fare-ponte-di-legno-tonale/sport/pista-nera-paradiso/",
      "https://www.pontedilegnotonale.com/it/ponte-di-legno-tonale-sci/piste/",
      "https://www.pontedilegnotonale.com/it/destinazione/il-consorzio/",
      wiki("Passo_del_Tonale"),
      wiki("Ghiacciaio_Presena"),
    ],
  },
  aprica: {
    kicker: "Fra Valtellina e Camonica",
    manifesto: "Sei chilometri di blu, anche al buio",
    aboutTitle: "Un paese lungo tre chilometri, sopra una sella",
    about: [
      "Aprica si allunga per circa tre chilometri sulla sella pianeggiante che divide la Valtellina dalla Val Camonica. La strada fu avviata dagli austriaci nel 1848, e prima del 1923 il paese era una frazione di Teglio. Oggi le piste arrivano a ridosso delle case.",
      "Palabione, Magnolta e Baradello: tre zone per 50 km di piste, più della metà facili. La Palabione è quella storica, con 1.100 metri di dislivello fino al paese; la Magnolta è nata negli anni Ottanta; sul Baradello corre la Superpanoramica, che si scia anche di sera.",
    ],
    stories: [
      {
        title: "La Superpanoramica accesa",
        text: "Parte a circa 1.950 metri e arriva in basso dopo sei chilometri, sempre blu. Dal 2021 la Superpanoramica del Baradello è illuminata, ed è considerata la pista illuminata più lunga d'Europa.",
      },
      {
        title: "Sunà da Mars",
        text: "A fine febbraio le sei contrade scendono in strada con i campanacci: è la Sunà da Mars, una festa fatta soprattutto di rumore. Quando i campanacci tacciono si va a tavola, e nel piatto c'è il mach.",
      },
      {
        title: "Le vacanze di Golgi",
        text: "Ad Aprica un albergo c'era già prima del 1870. Fra il 1880 e il 1913 vi soggiornò Camillo Golgi, lo scienziato il cui nome si incontra ancora oggi in ogni libro di biologia, alla voce apparato di Golgi.",
      },
      {
        title: "Orsi e sci stretti",
        text: "L'Osservatorio eco-faunistico alpino occupa 25 ettari in cui vivono anche orsi bruni. Chi alle discese preferisce il passo lento del fondo ha invece due zone di riferimento, Pian di Gembro e Trivigno.",
      },
    ],
    sources: [
      wiki("Aprica"),
      "https://www.apricaonline.com/it/montagna-inverno/la-super-panoramica-del-baradello",
      "https://www.in-lombardia.it/en/tourism-in-lombardy/valtellina/superpanoramica-baradello",
      "https://www.in-lombardia.it/turismo-in-lombardia/valtellina-turismo/osservatorio-eco-faunistico-alpino",
    ],
  },
  colere: {
    kicker: "Val di Scalve",
    manifesto: "Sotto la parete nord della Presolana",
    aboutTitle: "Una cabinovia nuova per una montagna severa",
    about: [
      "Colere guarda la Presolana dal lato più duro: la parete nord, quasi verticale sopra il paese, che culmina a 2.521 metri. Le piste salgono dai 1.060 metri della partenza ai 2.178 del Ferrantino, e dei 21,3 km totali quasi nessuno è facile.",
      "Il primo skilift è del 1968, la prima seggiovia degli anni Settanta. Nel 2023 la stazione è ripartita con impianti nuovi: una cabinovia da dieci posti che copre i primi 500 metri di dislivello in quattro minuti e mezzo, e una seggiovia a sei posti da Polzone verso Cima Bianca.",
    ],
    stories: [
      {
        title: "Diretta Carbonera",
        text: "Tremila metri di lunghezza, 544 di dislivello, colore nero: la Diretta Carbonera riporta a valle senza troppi giri. Per scendere con più calma ci sono la Presolana, sei chilometri, e la Vilminore, quattro e mezzo.",
      },
      {
        title: "Fluorite in alta quota",
        text: "Vicino al Rifugio Albani, ai piedi della Presolana, si estraeva la fluorite. Le miniere chiusero alla fine degli anni Settanta; dal 2010 un ecomuseo, intitolato Zanalbert, racconta il villaggio e il lavoro di chi viveva lassù.",
      },
      {
        title: "Tricolori in valle",
        text: "Colere ha ospitato i campionati italiani di sci alpino e, dal 22 al 25 marzo 2006, quelli di snowboard. Per una stazione di poco più di venti chilometri, in una valle laterale, non è un curriculum da poco.",
      },
    ],
    sources: [
      wiki("Colere"),
      wiki("Presolana"),
      "https://www.colere.it/impianti",
      "https://www.colere.it/nuovi-impianti",
      "https://www.valdiscalve.it/en/arte-e-cultura/villaggio-minatori-e-miniere-di-fluorite/",
    ],
  },
  "monte-pora": {
    kicker: "Val Seriana",
    manifesto: "Dal Pora si vede il Sebino",
    aboutTitle: "Dolce a ovest, ripido sulla Val Camonica",
    about: [
      "Il Monte Pora arriva a 1.880 metri sul confine fra le province di Bergamo e Brescia. Verso la Val Camonica cade ripido; a ovest si apre in pendii più dolci, ed è lì che stanno le piste. Dalla cima lo sguardo va dalla Presolana al Lago d'Iseo.",
      "Fra 1.387 e 1.880 metri corrono 14 km di tracciati, quasi tutti blu e rossi, serviti da sette impianti. Sulla mappa si leggono nomi di pascoli e valloni come Pian dell'Asen, Termen e Canalone del Vareno, più una pista intitolata a Fausto Radici.",
    ],
    stories: [
      {
        title: "Slalom tricolore, 2016",
        text: "I campionati italiani di sci alpino sono passati dal Pora nel 2005 e nel 2016. Nella seconda occasione lo slalom andò a Patrick Thaler e Irene Curtoni, il gigante maschile a Riccardo Tonetti.",
      },
      {
        title: "Il Giro del 2008",
        text: "La diciannovesima tappa del Giro d'Italia 2008 finì quassù e la vinse Vasil' Kiryenka. La stessa salita, qualche mese più tardi, torna a essere la strada di chi ha gli sci sul tetto.",
      },
      {
        title: "In volo dallo Scanapà",
        text: "Chi vola in parapendio decolla dal Monte Scanapà. Sotto restano il Passo della Presolana da una parte e le piste del Pora dall'altra; con l'aria limpida, dal Pora si distinguono perfino gli Appennini.",
      },
    ],
    sources: [
      wiki("Monte_Pora"),
      wiki("Comprensorio_sciistico_Presolana-Monte_Pora"),
      wiki("Campionati_italiani_di_sci_alpino"),
      "https://www.montepora.com/impianti/",
    ],
  },
  montecampione: {
    kicker: "Valle Camonica",
    manifesto: "Il Plan che vide scattare Pantani",
    aboutTitle: "Una stazione inventata negli anni Settanta",
    about: [
      "Prima del 1970 qui non c'era un paese. Poi arrivarono la strada da Vissone, il villaggio di Alpiaz intorno ai 1.200 metri e, verso la fine del decennio, il Plan: un unico grande complesso a circa 1.800 metri. Gli impianti furono costruiti fra il 1970 e il 1985.",
      "Le rosse fanno da sole 21 dei 30 km, fra 1.149 e 1.841 metri, con il Lago d'Iseo poco lontano. La stazione ha conosciuto anche anni difficili, fra la crisi del 2014 e gli alberghi rimasti vuoti, e un rilancio avviato nel 2016.",
    ],
    stories: [
      {
        title: "4 giugno 1998",
        text: "Marco Pantani vince la Cavalese-Plan di Montecampione, 243 km, staccando Pavel Tonkov negli ultimi tre. Al traguardo il vantaggio è di 57 secondi. Quel Giro d'Italia lo porterà a casa lui.",
      },
      {
        title: "Juniores, Tomba e Bocelli",
        text: "Nel 1993 Montecampione ospitò i Mondiali juniores di sci alpino. Tre anni dopo fu la volta del Parallelo di Natale, con due nomi che di solito non stanno sullo stesso manifesto: Alberto Tomba e Andrea Bocelli.",
      },
      {
        title: "Tornanti contro il tempo",
        text: "La strada che sale da Pian Camuno è anche un tracciato di gara. Dal 1985 vi si corre la cronoscalata Piancamuno-Montecampione, sugli stessi tornanti che d'inverno portano agli impianti.",
      },
    ],
    sources: [
      wiki("Montecampione"),
      wiki("Giro_d%27Italia_1998"),
      "https://www.bikeraceinfo.com/giro/giro1998.html",
    ],
  },
  "cima-piazzi": {
    kicker: "Valdidentro e Oga",
    manifesto: "Due versanti sotto la Cima Piazzi",
    aboutTitle: "Isolaccia da una parte, Oga dall'altra",
    about: [
      "Il comprensorio ha due ingressi: Isolaccia, in Valdidentro, e Oga con Le Motte. Da Isolaccia la cabinovia sale al Pian de la Mota, a 1.995 metri. Sopra tutto sta la Cima Piazzi, 3.440 metri, salita per la prima volta il 21 agosto 1867.",
      "Le piste misurano in tutto 19,6 km e arrivano a 2.360 metri. Le due discese più lunghe sono la Dei Cervi, 3.570 metri con 740 di dislivello, e la Doss Alt, che ne conta 3.200 con un salto di 650.",
    ],
    stories: [
      {
        title: "Il Forte Venini",
        text: "Sopra Oga c'è un forte costruito fra il 1908 e il 1912 e intitolato a Corrado Venini. Dopo il restauro è diventato un museo, aperto dal 2003: una deviazione facile per una giornata di brutto tempo.",
      },
      {
        title: "Dal Masucco",
        text: "Intorno ai 2.360 metri del Masucco si hanno davanti il Corno di San Colombano e la Cima Piazzi. È la quota più alta del comprensorio, e merita una sosta prima di cominciare a scendere.",
      },
    ],
    sources: [
      "https://www.cimapiazzi.eu/en/winter/ski-area/",
      "https://www.cimapiazzi.eu/en/winter/ski-area/lifts/",
      "https://www.fortedioga.it/en/il-forte/corrado-venini/",
      wiki("Cima_Piazzi"),
      wiki("Valdidentro"),
    ],
  },
  "passo-stelvio": {
    kicker: "Sci d'estate",
    manifesto: "Ottantotto tornanti, poi il ghiacciaio",
    aboutTitle: "Neve estiva sul valico stradale più alto d'Italia",
    about: [
      "A 2.758 metri, lo Stelvio è il passo stradale più alto d'Italia. La strada, progettata da Carlo Donegani, fu aperta nel 1825 dopo 63 mesi di lavori, con fino a 2.500 operai in cantiere. Conta 88 tornanti: 48 sul lato altoatesino, 40 su quello lombardo.",
      "Da novembre a maggio il passo è chiuso, e il calendario si ribalta: sul ghiacciaio del Livrio si scia nei mesi caldi, fra 2.760 e 3.450 metri, su 9 km di piste. Il ritiro del ghiaccio ha reso le interruzioni sempre più frequenti.",
    ],
    stories: [
      {
        title: "L'università dello sci",
        text: "All'inizio degli anni Cinquanta Giuseppe Pirovano e Giuliana Boerchio aprirono al passo una scuola estiva, presto soprannominata Università dello sci. Fra i ragazzi che ci lavorarono e si allenarono c'era un giovane Gustav Thöni.",
      },
      {
        title: "Un rifugio bergamasco",
        text: "Il Livrio, a 3.174 metri, fu costruito nei primi anni Trenta dal CAI di Bergamo. Ci si arriva con due funivie in successione: la prima sale dal passo al Trincerone, la seconda prosegue fino al ghiacciaio.",
      },
    ],
    sources: [
      wiki("Passo_dello_Stelvio"),
      "https://www.ilgiornale.it/news/stelvio-non-solo-sci-all-universit-neve.html",
      "https://www.valtellinasport.com/luoghi/passo-dello-stelvio/ski-area.htm",
      "https://www.valtourist.it/archives/1110",
    ],
  },
  lizzola: {
    kicker: "Valbondione",
    manifesto: "Cento abitanti e una conca a nord",
    aboutTitle: "Prima le miniere, poi gli skilift",
    about: [
      "Lizzola occupa una conca a circa 1.250 metri sopra Valbondione e conta un centinaio di abitanti. Nelle sue miniere si lavorava già in epoca romana, e fino al 1927 è stata un comune autonomo. La Società dei Vicini, che riunisce gli originari, affonda le radici nel Quattrocento.",
      "Diciotto dei venti chilometri di pista sono rossi, fra 1.262 e 2.028 metri, e l'esposizione a nord aiuta la neve a durare. I nomi da ricordare sono Rambasì e Sponda Vaga; per fermarsi ci sono i rifugi Campel e Mirtillo. Il bikepark esiste dal 2012.",
    ],
    stories: [
      {
        title: "Le cascate a calendario",
        text: "Poco lontano il Serio precipita per 315 metri in tre salti. Dal 1969 l'acqua viene lasciata scendere solo poche volte l'anno, perché a monte c'è una diga degli anni Trenta: per vederla bisogna controllare le date.",
      },
    ],
    sources: [
      wiki("Lizzola"),
      wiki("Cascate_del_Serio"),
      "https://nuovalizzola.it/",
      "https://www.valseriana.eu/sport-e-divertimento/sciare-a-valbondione-localita-lizzola/",
      "https://www.comune.valbondione.bg.it/it/vivere/cascate-del-serio",
    ],
  },
  borno: {
    kicker: "Altopiano del Sole",
    manifesto: "Piste tagliate dentro un bosco di abeti",
    aboutTitle: "Il lato nord del Monte Altissimo",
    about: [
      "Borno sta a 912 metri sull'Altopiano del Sole. Le piste salgono sul fianco nord del Monte Altissimo, interamente coperto da un bosco di abeti, fino a 1.694 metri. Dall'alto si vedono l'Adamello, la Presolana e il Lago d'Iseo.",
      "Sei impianti servono 12,8 km. La Pian d'Aprile scende per 2.500 metri con 402 di dislivello; la Direttissima copre lo stesso salto in 2.200 ed è la scelta di chi vuole stancare le gambe. A Borno si scia anche in notturna.",
    ],
    stories: [
      {
        title: "Massi dell'età del Rame",
        text: "In località Valzel de Undine, nel 1953, venne alla luce il primo di una serie di massi incisi durante l'età del Rame. Le stele di Borno fanno parte del patrimonio di arte rupestre della Valle Camonica.",
      },
    ],
    sources: [
      wiki("Borno"),
      "https://www.bornomontealtissimo.it/esplora-borno-monte-altissimo/skimap",
      "https://comune.borno.bs.it/luogo/borno-monte-altissimo",
      "https://www.visitbrescia.it/attivita/sciare-borno-ski-area-monte-altissimo/",
      "https://www.ccsp.it/en/valcamonica-rock-art-visiting-routes/",
    ],
  },
  piazzatorre: {
    kicker: "Val Brembana",
    manifesto: "Si scia sulla Torcola Vaga",
    aboutTitle: "Due Torcole, due storie diverse",
    about: [
      "Piazzatorre ha meno di quattrocento abitanti e due montagne con lo stesso nome, Torcola Vaga e Torcola Soliva. Le seggiovie quadriposto Gremei 1 e Gremei 2 servono la prima, fra 1.110 e 1.780 metri, per 4,2 km di piste.",
      "La Pista del Bosco è una rossa di circa due chilometri e mezzo, con più o meno 500 metri di dislivello; la Panoramica, blu, ne misura uno e mezzo. A 1.550 metri c'è il Rifugio Gremei. D'estate il paese ha ospitato i ritiri di squadre di calcio.",
    ],
    stories: [
      {
        title: "La Soliva del 1951",
        text: "Gli impianti storici della Torcola Soliva aprirono nel 1951-52 e chiusero nel 2005, salvo una breve ripresa dal 2010 al 2012. Nel luglio 2022 sono stati smontati; nel 2025 la Regione ha destinato quasi quattordici milioni al rilancio di Piazzatorre.",
      },
    ],
    sources: [
      wiki("Piazzatorre"),
      "https://www.neveitalia.it/ski/piazzatorre/",
      "https://valbrembanaweb.com/piazzatorre-si-smontano-le-storiche-seggiovie-di-torcola-soliva-il-comune-prepara-un-nuovo-progetto/",
      "https://www.valbrembanaweb.com/redazionale/notizie-dalla-val-brembana/piazzatorre-13-milioni-dalla-regione-si-tornera-a-sciare-in-torcola-soliva/",
    ],
  },
  teglio: {
    kicker: "Prato Valentino",
    manifesto: "Una terrazza al sole davanti alle Orobie",
    aboutTitle: "Il paese che ha dato il nome alla Valtellina",
    about: [
      "Prato Valentino è una terrazza a circa 1.690 metri sopra Teglio, esposta a sud e rivolta verso le Orobie. I tracciati censiti misurano 9 km, tutti facili o medi, fino a 2.340 metri. Dal 1960 al 1984 ci si saliva dal paese in cabinovia. Gli impianti risultano fermi dal 2025.",
      "Teglio merita la deviazione anche lasciando gli sci in macchina: a Palazzo Besta un antiquarium conserva stele preistoriche trovate in zona, e dal nome del paese viene quello dell'intera Valtellina. A tavola la questione è una sola, i pizzoccheri.",
    ],
    stories: [
      {
        title: "Pizzoccheri con accademia",
        text: "A Teglio il piatto simbolo della valle ha un'istituzione tutta sua, l'Accademia del pizzocchero, che ne custodisce la ricetta. Il paese se ne considera la patria: ordinarli altrove, da queste parti, è quasi una provocazione.",
      },
    ],
    sources: [
      wiki("Teglio"),
      "https://www.teglioturismo.com/dettaglio-proposta/emozioni-e-sport/sci/",
      "https://viaggi.corriere.it/itinerari-e-luoghi/prato-valentino-teglio-cosa-fare-ristoranti-hotel/",
      "https://www.in-lombardia.it/visitare-la-lombardia/active-green/sciare-prato-valentino",
    ],
  },
  bagolino: {
    kicker: "Piana del Gaver",
    manifesto: "Sci di fondo sotto il Blumone",
    aboutTitle: "Una piana a 1.500 metri, impianti fermi",
    about: [
      "La piana del Gaver è lunga due chilometri e mezzo e larga circa 450 metri, a quota 1.500, sotto i 2.843 metri del Cornone di Blumone. Il territorio è del comune di Breno, ma il paese di riferimento è Bagolino, a tredici chilometri.",
      "Skiresort.it segnala il comprensorio, 15 km e sei impianti, come temporaneamente non in funzione. Le risalite storiche del Monte Misa hanno girato fino al 2013: sui vecchi tracciati oggi si sale con le pelli, mentre sulla piana ci sono anelli di fondo da 2,5 e 5 km.",
    ],
    stories: [
      {
        title: "Il paese del Bagòss",
        text: "Bagolino è un borgo medievale conosciuto per due motivi molto diversi: il suo Carnevale e il Bagòss, il formaggio del posto. Chi arriva al Gaver per una giornata di fondo ci passa in mezzo comunque.",
      },
    ],
    sources: [
      wiki("Piana_del_Gaver"),
      wiki("Bagolino"),
      "https://bagolinoinfo.it/inverno-a-bagolino/alpinismo-fondo-ciaspole-bagolino/",
      "https://www.visitbrescia.it/attivita/gaver-sci-di-fondo/",
    ],
  },
  maniva: {
    kicker: "Val Trompia",
    manifesto: "Dal Dasdana si vede il Garda",
    aboutTitle: "La neve a cinquanta chilometri da Brescia",
    about: [
      "Il Passo del Maniva, 1.664 metri, divide la Val Trompia dalla Val Sabbia ed è a una cinquantina di chilometri da Brescia. Gli impianti ci sono dagli anni Sessanta. Dai 2.088 metri del Dasdana, nelle giornate limpide, si vedono l'Adamello e il Lago di Garda.",
      "Tredici chilometri e mezzo su venti sono segnati in blu, serviti da sette impianti. Chi cerca altro ha le rosse Persek e la Zocchi, una nera che scende dentro il bosco. Attorno al passo si visitano ancora trincee e caverne della Prima guerra mondiale.",
    ],
    stories: [
      {
        title: "Le parabole della Nato",
        text: "Sul Dosso dei Galli, a 2.196 metri, una base Nato lavorò dal 1969 al 1995 per la rete di comunicazioni Ace High. Due antenne paraboliche gigantesche servivano a far arrivare i segnali oltre l'orizzonte.",
      },
    ],
    sources: [
      wiki("Passo_del_Maniva"),
      "https://www.manivaski.it/en_EN/ski-area/index.php",
      "https://www.neveitalia.it/ski/maniva/",
      "https://www.tacticalgame.it/location/ex-base-nato-maniva",
      "https://www.visitvalletrompia.it/en/experiences/activities/sport-and-nature/parks-and-outdoor-areas/maniva-ski-resort/",
    ],
  },
  pescegallo: {
    kicker: "Valgerola",
    manifesto: "Sotto i Denti della Vecchia",
    aboutTitle: "La stazione valtellinese più vicina a Milano",
    about: [
      "In fondo alla Valgerola una seggiovia sale da 1.450 a 1.850 metri; da lì uno skilift arriva a quota 2.000, sotto la Bocchetta di Salmurano. Di fianco spuntano i Denti della Vecchia, le guglie della Rocca di Pescegallo che danno alla conca il suo profilo.",
      "Nei 9,6 km c'è spazio per chi comincia, ma le due piste da ricordare sono la Curtoni, rossa di tre chilometri, e la Scala, nera con 400 metri di dislivello. Chi ha le pelli punta al Pizzo dei Tre Signori, 2.554 metri.",
    ],
    stories: [
      {
        title: "Forme di dieci anni",
        text: "A Gerola Alta una casera raccoglie ogni settembre il formaggio prodotto negli alpeggi con il metodo storico. In cantina riposano più di tremila forme, e le migliori possono superare i dieci anni di stagionatura.",
      },
      {
        title: "Il cemento in teleferica",
        text: "La diga del lago di Pescegallo fu costruita fra il 1948 e il 1949. Cemento e materiali salivano da Gerola Alta appesi a una teleferica, trasformata più tardi in funivia; la strada fino al coronamento venne dopo.",
      },
    ],
    sources: [
      "https://www.pescegallovalgerola.it/fupes/inverno/sci-alpino/",
      "https://www.pescegallovalgerola.it/fupes/servizi/servizi-utili/impianti-fupes/",
      "https://www.valgerolaonline.it/attivita/ski-area/",
      wiki("Gerola_Alta"),
      "https://storicoribelle.com/casera-di-stagionatura/",
      "https://fondazionebombardieri.it/sites/default/files/2020-12/orobie%202017.pdf",
    ],
  },
  "spiazzi-di-gromo": {
    kicker: "Alta Val Seriana",
    manifesto: "La Vodala, di giorno e di sera",
    aboutTitle: "Pini, piste rosse e un rifugio a 1.700 metri",
    about: [
      "Gli Spiazzi partono da 1.156 metri, sopra Gromo, e con la seggiovia Vodala superano i 1.700. Dodici dei quindici chilometri sono rossi, fra pinete e vista sul Timogno. In alcune sere il Rifugio Vodala e la sua pista restano aperti per chi sale con le pelli.",
      "Gromo, più in basso, era chiamata la piccola Toledo per le sue fucine di armi. Oggi è un borgo con la Bandiera arancione del Touring Club, e vale una sosta prima di riprendere la strada della valle, magari ancora con gli scarponi nel bagagliaio.",
    ],
    stories: [
      {
        title: "La frana del 1666",
        text: "Il 1º novembre 1666 una frana distrusse trentadue fucine di Gromo e uccise sessantasette persone. Il paese viveva di lame e armi forgiate, e perse in un solo giorno una parte del suo mestiere.",
      },
      {
        title: "Il Bus di Tacoi",
        text: "L'ingresso è a circa 1.550 metri. Dentro, la grotta si sviluppa per 1.217 metri e scende fino a 189 di profondità: un posto da speleologi attrezzati, non una curiosità da raggiungere con gli sci.",
      },
    ],
    sources: [
      "https://www.valseriana.eu/sport-e-divertimento/sciare-a-spiazzi-di-gromo/",
      "https://www.spiazzidigromo.it/inverno.html",
      wiki("Gromo"),
      "https://www.visitbergamo.net/oggetto/spiazzi-di-gromo/",
    ],
  },
  "san-simone": {
    kicker: "Sopra Valleve",
    manifesto: "Una stazione del 1972, in attesa",
    aboutTitle: "Sei impianti fermi in una conca nevosa",
    about: [
      "San Simone nacque nel 1972 sopra Valleve, a 1.668 metri, come stazione costruita da zero. Gli impianti si fermarono nel 2017 con il fallimento della società che li gestiva, e skiresort.it segnala il comprensorio come temporaneamente non in funzione.",
      "Restano 10,5 km di tracciati fino a 2.100 metri, in una conca riparata dal vento dove dopo le due del pomeriggio il sole non tocca più la neve. Foppolo e Carona sono vicine, ma un collegamento sci ai piedi non c'è mai stato.",
    ],
    stories: [
      {
        title: "Adesso si sale a piedi",
        text: "Dal piazzale degli ex impianti la traccia per la Baita del Camoscio viene battuta: poco più di un chilometro, un quarto d'ora di cammino. Con ciaspole o pelli si prosegue verso il Passo di Lemma, con artva, pala e sonda.",
      },
      {
        title: "Ferro, rame e argento",
        text: "Prima dello sci, Valleve aveva le miniere: ferro, rame e argento, con tributi versati ai monasteri di Astino e Pontida. Le valanghe del 1780 e del 1815 ricordano che l'inverno, qui, non era uno svago.",
      },
    ],
    sources: [
      wiki("Valleve"),
      "https://valbrembanaweb.com/san-simone-50-anni-fa-la-nascita-ora-forse-la-rinascita-accordo-quarti-comune/",
      "https://baitadelcamoscio.it/attivita",
      "https://abandonedskitowns.com/resorts/san-simone.html",
    ],
  },
  "pian-del-poggio": {
    kicker: "Oltrepò Pavese",
    manifesto: "Lo sci più a sud della Lombardia",
    aboutTitle: "L'unica stazione della provincia di Pavia",
    about: [
      "Pian del Poggio è il centro abitato più meridionale della Lombardia e il più alto della provincia di Pavia: 1.335 metri, sull'Appennino, vicino alle sorgenti dello Staffora. Una seggiovia biposto porta sul Monte Chiappo, a quasi 1.700 metri.",
      "Le piste sono poche, 2,5 km secondo skiresort.it, e il bello sta in cima: Lombardia, Piemonte ed Emilia-Romagna si toccano accanto a una statua di San Giuseppe. Nelle giornate terse si vedono le Alpi da un lato e il mare dall'altro.",
    ],
    stories: [
      {
        title: "Inaugurata senza neve",
        text: "Il 20 dicembre 2014 la seggiovia tornò a girare dopo cinque anni di chiusura, grazie ai fondi di Regione, Provincia e Comuni. Al taglio del nastro mancava soltanto la neve.",
      },
      {
        title: "In discesa, ma in bici",
        text: "Il bike park ha quattro tracciati da downhill, in parte ripresi da quello di un vecchio campionato italiano. Dal 2017 al 2019 è partito da qui il circuito nazionale Gravitalia.",
      },
    ],
    sources: [
      wiki("Pian_del_Poggio"),
      wiki("Monte_Chiappo"),
      "https://www.seggioviapiandelpoggio.it/",
      "https://www.asdpiandelpoggio.it/",
      "https://ricerca.gelocal.it/laprovinciapavese/archivio/laprovinciapavese/2014/12/20/VO_46_01.html",
    ],
  },
  "val-palot": {
    kicker: "Sopra Pisogne",
    manifesto: "Una pista corta che formava campioni",
    aboutTitle: "Una conca fra il Guglielmo e il Sebino",
    about: [
      "La Val Palot è una conca di prati e boschi nel comune di Pisogne, ai piedi del Monte Guglielmo e a pochi chilometri dal Lago d'Iseo. I tracciati censiti misurano 3 km, fra 1.060 e 1.350 metri di quota. Gli impianti risultano fermi da dicembre 2024.",
      "Per oltre cinquant'anni è stata il riferimento di sci club e famiglie del Sebino e della Valle Camonica. La strada prosegue verso il Colle di San Zeno e Pezzaze; con le condizioni giuste la zona si presta a ciaspole e scialpinismo.",
    ],
    stories: [
      {
        title: "La Duadello e le nazionali",
        text: "Sulla Duadello, breve ma piena di cambi di pendenza, si sono allenati Stefano Gross, Luca De Aliprandini e Tommaso Sala. Con loro sono passate squadre nazionali da Svezia, Stati Uniti, Canada e Giappone.",
      },
      {
        title: "Oro sotto i prati",
        text: "In questa valle si cercava l'oro. Le miniere, di origine antica, restarono attive fino alla Seconda guerra mondiale; oggi le gallerie sono chiuse e di quel lavoro resta soprattutto il ricordo.",
      },
    ],
    sources: [
      wiki("Val_Palot"),
      "https://www.neveitalia.it/ski/valpalot/",
      "https://www.ilgiorno.it/brescia/cronaca/pista-sci-rdzg1lig",
    ],
  },
  "pian-delle-betulle": {
    kicker: "Sopra Margno",
    manifesto: "Un villaggio di neve senza automobili",
    aboutTitle: "Si arriva in funivia, o a piedi",
    about: [
      "Al Pian delle Betulle non si arriva in macchina. Da Margno la funivia impiega cinque minuti; in alternativa ci sono venti minuti di cammino dall'Alpe di Paglio. Una volta su si trovano una chiesetta, un piccolo lago e pochi residenti stabili.",
      "Le piste misurano 2,6 km fra 1.550 e 1.801 metri, con quattro impianti. La triposto Cima Laghetto serve la parte alta, il tappeto Baby quella dei bambini; sulla mappa si leggono Presepe, Morosoi e Bosco. La montagna è il Cimone di Margno.",
    ],
    stories: [
      {
        title: "La tenda degli alpini",
        text: "Nel 1941, sul fronte albanese, gli alpini del Morbegno fecero voto di costruire una chiesetta sulle montagne di casa. Mario Cereghini la disegnò come una tenda, con il campanile simile a un minareto; nel 1959 la consacrò Montini, futuro Paolo VI.",
      },
    ],
    sources: [
      wiki("Pian_delle_Betulle"),
      wiki("Chiesa_della_Madonna_degli_Alpini_(Margno)"),
      "https://fondoambiente.it/luoghi/chiesetta-votiva-battaglione-morbegno?ldc=",
      "https://www.leccoonline.com/notizie/85152/quel-voto-d-rsquo-albania-degli-alpini-del-morbegno",
    ],
  },
  "monte-poieto": {
    kicker: "Aviatico",
    manifesto: "L'idea venne ad Aspen, nel 1957",
    aboutTitle: "Un balcone fra Seriana e Brembana",
    about: [
      "Il Monte Poieto è un pianoro erboso a 1.360 metri, fra la Val Seriana e la Val Brembana. La bidonvia da Aviatico è ferma dal gennaio 2024 ed è stata smontata nell'agosto 2025: gli impianti risultano fermi e il rifugio in cima è chiuso.",
      "Di sci restava poco già prima, 1,7 km secondo skiresort.it. Si sale a piedi, soprattutto per la vista, che prende Presolana, Alben, Arera e la pianura, o per camminare fra le rocce della Cornagera e lungo la traversata verso il Monte Suchello.",
    ],
    stories: [
      {
        title: "Una club house all'americana",
        text: "Nel 1957 lo sciatore Mario Grigis andò ad Aspen per un congresso e tornò con un'idea. Due anni dopo il Poieto aveva club house, bidonvia e skilift; negli anni Settanta vi gareggiarono Thoeni e Gros.",
      },
    ],
    sources: [
      wiki("Monte_Poieto"),
      "https://www.ecodibergamo.it/stories/premium/valle-seriana/aviatico-addio-alla-bidonvia-che-portava-al-poieto-o_3231152_11/",
      "https://comune.aviatico.bg.it/luoghi/2943775/monte-poieto",
      "https://retrofutur.org/retrofutur/app/main?DOCID=100000339",
    ],
  },
  presolana: {
    kicker: "Passo della Presolana",
    manifesto: "Nel 1938 si saliva in slittovia",
    aboutTitle: "Un valico per i primi metri sugli sci",
    about: [
      "Il valico sta a 1.297 metri, fra il massiccio della Presolana e il Monte Scanapà, sulla strada che unisce Val Seriana e Val di Scalve. Le piste rimaste sono corte, 1,4 km in tutto fra 1.194 e 1.368 metri: misure da primi passi.",
      "Fino a qualche anno fa si sciava anche dallo Scanapà, servito da una seggiovia biposto del 2002, chiusa nel 2020 e smontata nel 2022. Per giornate più lunghe ci sono, a poca distanza, il Monte Pora e la stazione di Colere.",
    ],
    stories: [
      {
        title: "La slitta da venti posti",
        text: "Nel 1938 il passo ebbe il primo impianto a fune per sciatori della Bergamasca: una slittovia, cioè una grande slitta con le panche trainata da un cavo, che portava fino a venti persone alla volta.",
      },
      {
        title: "Garzelli nel 2004",
        text: "Il Giro d'Italia passa dalla Presolana dal 1938, lo stesso anno della slittovia. Nel 2004 una tappa si concluse qui e la vinse Stefano Garzelli, su una salita che d'inverno appartiene alle auto con gli sci.",
      },
    ],
    sources: [
      wiki("Passo_della_Presolana"),
      wiki("Comprensorio_sciistico_Presolana-Monte_Pora"),
      wiki("Presolana"),
    ],
  },
  selvino: {
    kicker: "Monte Purito",
    manifesto: "Il paese di Paoletta Magoni",
    aboutTitle: "Piste piccole, un oro olimpico",
    about: [
      "A Selvino si scia sul Monte Purito, fra 946 e 1.111 metri: 1,1 km e tre impianti, una misura da scuola. In cima c'è il Rifugio 1111, che porta il nome della quota. Da Albino si può salire in funivia, aperta alla fine degli anni Cinquanta.",
      "Dallo sci club del paese sono passati nomi come Compagnoni, Ceccarelli e Bergamelli. Per una stazione che si scende in pochi minuti è un elenco sproporzionato. A quote così basse, però, tutto dipende dalla neve: meglio informarsi prima di mettersi in viaggio.",
    ],
    stories: [
      {
        title: "Sarajevo, 17 febbraio 1984",
        text: "Paoletta Magoni ha diciannove anni quando vince lo slalom olimpico di Sarajevo. È il primo oro ai Giochi per lo sci alpino femminile italiano. A Selvino una pista porta il suo nome.",
      },
      {
        title: "Un mare tropicale in cima",
        text: "Le rocce del Purito conservano fossili di un mare tropicale di circa 220 milioni di anni fa. Dove oggi i bambini imparano a frenare a spazzaneve, allora si nuotava in acqua tiepida.",
      },
    ],
    sources: [
      wiki("Selvino"),
      wiki("Paola_Magoni"),
      "https://www.selvinosport.it/attivita/sci/",
      "https://www.skiresort.com/en/ski-resort/monte-purito-selvino/ski-lifts/",
    ],
  },
  "passo-forcora": {
    kicker: "Val Veddasca",
    manifesto: "Uno skilift sopra il Lago Maggiore",
    aboutTitle: "L'unico skilift in provincia di Varese",
    about: [
      "Un impianto, una pista di circa un chilometro sul Monte Cadrigna, 125 metri di dislivello: la Forcora è tutta qui, ed è l'unico posto della provincia di Varese dove si scia con uno skilift. Il confine svizzero passa a pochi metri.",
      "Con il cielo pulito il panorama comprende il Lago Maggiore, il Monte Rosa e le montagne del Gottardo. Il CAI di Luino vi tiene la sua scuola di sci: fra 1.179 e 1.304 metri c'è quello che serve per imparare a curvare e a fermarsi.",
    ],
    stories: [
      {
        title: "La Madonna della Neve",
        text: "Al passo c'è una cappella del Settecento dedicata alla Madonna della Neve, ampliata nel 1845. Per un posto che ogni inverno aspetta le nevicate, il nome sembra scelto con un certo anticipo.",
      },
    ],
    sources: [
      "https://www.forcoraski.it/",
      "https://www.vallidelverbano.it/forcora/",
      wiki("Passo_della_Forcora"),
    ],
  },
  schilpario: {
    kicker: "Sotto il Pizzo Camino",
    manifesto: "Sci stretti in mezzo agli abeti",
    aboutTitle: "Più fondo che discesa",
    about: [
      "A Schilpario lo sci si fa soprattutto in piano: la Pista degli Abeti conta oltre dieci chilometri di fondo, con un tratto di 1.500 metri illuminato. La discesa si riduce alla Sciovia Paradiso, 0,7 km fra 1.135 e 1.254 metri.",
      "La Paradiso è un pendio soleggiato per chi comincia, con una pista da slittino accanto. Nei dintorni ci sono la cascata del Vò, alta 25 metri, e un museo dell'illuminazione in miniera che raccoglie duemila lampade.",
    ],
    stories: [
      {
        title: "In miniera col trenino",
        text: "Al Gaffione, dal 1998, si visita il parco minerario Bonicelli, in parte a bordo di un trenino. Il percorso copre circa due chilometri e mezzo dei sessanta di gallerie scavati in questa montagna.",
      },
    ],
    sources: [
      wiki("Schilpario"),
      "https://www.valdiscalve.it/sport-e-divertimento/skilift-paradiso/",
      "https://www.in-lombardia.it/visitare-la-lombardia/vacanze-in-montagna-lombardia/schilpario",
      "https://www.valseriana.eu/territorio/schilpario/",
    ],
  },
  "lanzo-intelvi": {
    kicker: "Valle d'Intelvi",
    manifesto: "Un balcone sopra il lago di Lugano",
    aboutTitle: "L'ultima stazione della provincia di Como",
    about: [
      "La Sighignola si alza sopra il Lago di Lugano, sul confine svizzero, e il suo belvedere è chiamato Balcone d'Italia. Di fronte c'è il Monte Rosa; nelle giornate buone si intravede il Cervino. È l'ultima stazione di sci alpino rimasta in provincia di Como.",
      "Due impianti servono circa un chilometro: un campo scuola con il tappeto e la Boscone, una pista media adatta anche a chi ha poca esperienza. Per chi preferisce il fondo ci sono anelli da 3 e 3,75 km; con le pelli si va verso il Generoso.",
    ],
    stories: [
      {
        title: "La funivia mai finita",
        text: "Nel 1969 fu approvata una funivia che da Campione d'Italia doveva arrivare in cima alla Sighignola. I lavori non si conclusero mai, e la grande struttura rimase incompiuta fino alla demolizione, nel 2012.",
      },
    ],
    sources: [
      wiki("Sighignola"),
      wiki("Lanzo_d%27Intelvi"),
      "https://www.dovesciare.it/localita/lanzo-dintelvi-sighignola",
      "https://www.laprovinciadicomo.it/stories/premium/lago-e-valli/alla-sighignola-si-torna-a-sciare-domani-apre-il-campo-scuola-o_1939256_11/",
    ],
  },
  "alpe-cainallo": {
    kicker: "Esino Lario",
    manifesto: "Alle porte del Moncodeno",
    aboutTitle: "Una pista ferma, una montagna piena di grotte",
    about: [
      "Sopra Esino Lario, poco oltre i 1.200 metri, il Cainallo è stato una piccola stazione dagli anni Settanta. Negli ultimi tempi i volontari di Esino 2000 tenevano in moto un tappeto di 88 metri; l'associazione si è sciolta nell'ottobre 2024.",
      "Skiresort.it segnala l'alpe come temporaneamente non in funzione. Resta il punto di partenza per chi sale verso la Grigna e i rifugi Bogani e Bietti: d'estate è una camminata, con la neve servono attrezzatura, esperienza e un occhio al bollettino valanghe.",
    ],
    stories: [
      {
        title: "La ghiacciaia di Leonardo",
        text: "Il Moncodeno è un altopiano carsico con cinque o seicento grotte. Una di queste conserva il ghiaccio: ne lasciò testimonianza Leonardo da Vinci, e dopo di lui se ne occuparono Stenone e Antonio Stoppani.",
      },
    ],
    sources: [
      wiki("Esino_Lario"),
      "https://it.wikivoyage.org/wiki/Esino_Lario",
      "https://www.dovesciare.it/localita/cainallo_esino_lario",
      "https://abandonedskitowns.com/resorts/alpe-cainallo.html",
    ],
  },
  "conca-dell-alben": {
    kicker: "Val Serina",
    manifesto: "La neve resta dove manca il sole",
    aboutTitle: "Nell'ombra della parete nord dell'Alben",
    about: [
      "La conca sta sotto la parete nord del Monte Alben, 2.019 metri. D'inverno il sole resta nascosto dietro la montagna e la neve ne approfitta: dura più a lungo di quanto farebbero pensare i 1.345 metri della partenza.",
      "L'impianto appartiene dal 1999 ai comuni di Oltre il Colle e Serina, e lo gestisce lo Sci Club Valserina. Serve un chilometro di pista di media difficoltà; accanto, una lunga traccia di fondo passa in mezzo agli abeti.",
    ],
    stories: [
      {
        title: "Gamba Cotta, pista omologata",
        text: "Il nome promette fatica. La Gamba Cotta è stata omologata dalla FISI il 4 novembre 2025 per slalom e gigante: un chilometro può bastare per organizzare gare ufficiali senza uscire dalla valle.",
      },
      {
        title: "Una primula solo sua",
        text: "Sul Monte Alben cresce la Primula albenensis, riconosciuta come specie a sé nel 1993. È un endemismo, cioè una pianta legata a un'area ristretta, e del monte porta anche il nome.",
      },
    ],
    sources: [
      "https://www.visitoltreilcolle.it/cosa-fare/impianti-risalita-zambla",
      "https://www.dovesciare.it/localita/oltre_il_colle",
      "https://www.visitbrembo.it/en/item/nordic-and-alpine-ski-slopes-mount-alben/",
      wiki("Monte_Alben"),
    ],
  },
  "piani-di-artavaggio": {
    kicker: "Sopra Moggio",
    manifesto: "Una funivia e quattro tappeti",
    aboutTitle: "Da sette skilift a un parco per bambini",
    about: [
      "Un tempo sull'altopiano c'erano circa venti chilometri di piste e sette skilift, chiusi nel 2000. Un anno dopo si fermò anche la funivia da Moggio, in servizio dal 1961. Ha ripreso a girare nel 2006, e i Piani hanno cambiato mestiere.",
      "Oggi ci sono quattro tappeti per bambini e principianti, mezzo chilometro di neve battuta attorno ai 1.630 metri. Il resto dell'altopiano, che sale da 1.600 a circa 2.000 metri, è rimasto senza impianti e si attraversa con le proprie gambe.",
    ],
    stories: [
      {
        title: "Due ore di cammino",
        text: "La funivia parte da Moggio, ma ai Piani si arriva anche camminando, in circa due ore. Chi sale a piedi si guadagna l'altopiano un passo alla volta e può sempre decidere di scendere in cabina.",
      },
    ],
    sources: [wiki("Piani_di_Artavaggio")],
  },
};
