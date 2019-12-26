Ext.define('top.tools.DataSource', {
  extend: 'Ext.util.Observable',

  requires: [
    'top.service.fix.Controller',
    'Ext.util.TaskManager',
    'top.tools.YQLRequest',
    'top.tools.IEXServerEvents'
  ],

  config: {
    url: '',
    path: '',
    query: '',
    delay: 10000,
    infinity: true,
    staticUrlPart: '',
    dataExtractor: null,
    prepareValue: null,
    hasSymbols: false,
    keyIndex: 5,
    fixSymbols: []
  },

  mapFIXSecurity: {
    15: 'Currency',
    22: 'SecurityIdSource',
    48: 'SecurityId',
    55: 'Symbol',
    106: 'Issuer',
    107: 'Name'
  },
  mapIEX: {//GET
    "symbol": "Symbol",
    "companyName": "Name",
    "primaryExchange": "Exchange",
    //"calculationPrice": "tops",
"open" :"Open",
"close":"Close",
"high":"High",
"low":"Low",
"marketCap":"MarketCap",
"peRatio":"PE_Ratio",
"ytdChange": "YtdChange",


    //"iexRealtimePrice": "LastTradePrice",
    //"iexRealtimeSize": "LastTradeVolume",

    //"iexLastUpdated": 1498748839398,
    //"delayedPrice": 144.41,
    //"delayedPriceTime": 1498748005359,
    ///      "previousClose": "Close",
    ///     "change": "Change",
    ///      "changePercent": "ChangePercent",
    //"iexMarketPercent": 0.00948,
    ///      "iexVolume": "Volume",
    // "avgTotalVolume": 29623234,
    ///       "iexBidPrice": "Bid",
    ///       "iexBidSize": "BidSize",
    ///       "iexAskPrice": "Ask",
    ///       "iexAskSize": "AskSize",
    //  "marketCap": 751627174400,
    // "peRatio": 16.86,
    // "week52High": 156.65,
    //"week52Low": 93.63
  },
  mapIEX2: {
    "symbol": "Symbol",
    "bidPrice": "Bid",
    "bidSize": "BidSize",
    "askPrice": "Ask",
    "askSize": "AskSize",
    "volume": "Volume",
    "lastSalePrice": "LastTradePrice",
    "lastSaleSize": "LastTradeVolume",

    "lastSaleTime":"LastTradeTime",
     "change": "Change",
     "changePercent": "ChangePercent",

  },


  mapIEXv2: {
    "symbol": "Symbol",
    "iexBidPrice": "Bid",
    "iexBidSize": "BidSize",
    "iexAskPrice": "Ask",
    "iexAskSize": "AskSize",
    "avgTotalVolume": "Volume",
    "latestPrice": "LastTradePrice",
    "latestVolume": "LastTradeVolume",
    "latestUpdate":"LastTradeTime",
    "companyName": "Name",
    "exchange": "Exchange",
    "open" :"Open",
    "close":"Close",
    "high":"High",
    "low":"Low",
    "marketCap":"MarketCap",
    "peRatio":"PE_Ratio",
    "ytdChange": "YtdChange",
    "change": "Change",
    "changePercent": "ChangePercent",
    "volume": "Volume",
    "country": "country",
    "currency": "currency"

  },

  constructor: function (config) {
    this.initConfig(config);
    this.IEXSE = Ext.create('top.tools.IEXServerEvents', {callback: this.updateFromServerEvents.bind(this)} );
    this.symbolsCommon = {};
    this.stopped= false;
    this.data= [];
    this.keyMap= {};
    this.keyMapFix= {};
    this.onWSubscribers= []; //array of fix session on which subscribed
    this.outgoingSeqNum= 0;
    this.fixKeysActive= {};
    this.MDReqID= {};
    this.lastSymbols= '';
    this.lastFixSymbolsLength= 0;
  },



resume: function (symbols, fixSymbols, isNew) { //isNew reopen
    var me = this;
    this.setUrl(symbols);
    this.setHasSymbols(symbols.length > 0);
    this.setFixSymbols(fixSymbols);
    console.log('DS resume $$$$fixSymbols', fixSymbols);
    var symbolsChanged = this.lastSymbols !== symbols || (isNew && this.getHasSymbols());
    var fixSymbolsChanged = this.lastFixSymbolsLength !== fixSymbols.length || (isNew && fixSymbols.length > 0);
    if (!me.sessionWatcherInited) {
      CONTROLLER.fix.on('session_ready', this.sessionReady.bind(this));
      CONTROLLER.fix.on('session_closed', this.sessionClosed.bind(this));
      me.sessionWatcherInited = true;
      console.log('DS me.sessionWatcherInited');
    }
    this.lastSymbols = symbols;
    this.lastFixSymbolsLength = fixSymbols.length;
    if (symbolsChanged) {

      var ar = symbols.length > 1 ? symbols.substr(1).split('+') : [];
      ar.forEach(function(s){
         if ( !me.symbolsCommon[s] ) {

          me.getIEXStaticPart(s).then( function(comData) {
            me.updateFromServerEvents([comData], true)
          })
        }
      });
      this.IEXSE.update(ar.join(','));
      if (this.timer > 0) {
        clearTimeout(this.timer);
        this.timer = 0;
      }

    }

    if (fixSymbolsChanged) {
      this.processFix();
    }
  },

  getKey: function (fixObj) {
    return fixObj.server + '_' + fixObj.Symbol;
  },

  processFix: function (skipUnsubscribe) {
    var me = this, fixRecs = [], fixSymbols = me.getFixSymbols();
    me.stopped = false;
    //unsubscribe
    var newKeys = fixSymbols.map(function(k){return me.getKey(k)});
    if (!skipUnsubscribe) {
      Object.keys(me.fixKeysActive).forEach(function (activeKey) {
        if (!newKeys.includes(activeKey)) {
          delete me.fixKeysActive[activeKey];
          var ar = activeKey.split('_');
          console.log('FIX UNSUBSCRIBE =========> ', activeKey);
          me.unsubscribeFix({server: ar[0], Symbol: ar[1]});
        }
      });
    }
    if (fixSymbols.length > 0) {
      console.log('set fixSymbols'+fixSymbols);
      fixSymbols.filter(function(fixSymbolObj){return !me.fixKeysActive[me.getKey(fixSymbolObj)]}).forEach(function (fixSymbolObj) {
        console.log('FIX SUBSCRIBE => ', fixSymbolObj);
        var fix = CONTROLLER.fix.getSession(fixSymbolObj.server);
        fixRecs.push(me.subscribeFixSymbol(fixSymbolObj, fix));

      });
      Ext.Deferred.all(fixRecs).then(
         function (recs) {
           recs = _.filter(recs, function (r) {
             return r;
           });
           if (me.processCallback && !me.stopped) {
             me.processCallback(recs, false, true);
           }

          // me.fixData =  me.fixData[].concat(recs);
         }
      )
    }
  },

/*
 QUOTE  SSEdata: [{"symbol":"SPY","companyName":"SPDR S&P 500 ETF Trust","calculationPrice":"tops","open":290.27,"openTime":1555335000068,"close":290.16,"closeTime":1555099200376,"high":290.35,"low":289.075,"latestPrice":289.82,"latestSource":"IEX real time price","latestTime":"2:22:29 PM","latestUpdate":1555352549691,"latestVolume":29394152,"iexRealtimePrice":289.82,"iexRealtimeSize":100,"iexLastUpdated":1555352549691,"delayedPrice":289.9,"delayedPriceTime":1555351650506,"extendedPrice":290.25,"extendedChange":0.43,"extendedChangePercent":0.00148,"extendedPriceTime":1555335000337,"previousClose":290.16,"change":-0.34,"changePercent":-0.00117,"iexMarketPercent":0.019216985746008254,"iexVolume":564867,"avgTotalVolume":72996084,"iexBidPrice":289.78,"iexBidSize":3200,"iexAskPrice":289.84,"iexAskSize":3000,"marketCap":0,"peRatio":null,"week52High":293.94,"week52Low":233.76,"ytdChange":0.158635}]
 QUOTE GET 1     {"symbol":"AAPL","companyName":"Apple, Inc.","calculationPrice":"tops","open":198.53,"openTime":1555335000785,"close":198.87,"closeTime":1555099200349,"high":199.85,"low":198.01,"latestPrice":198.98,"latestSource":"IEX real time price","latestTime":"2:24:54 PM","latestUpdate":1555352694198,"latestVolume":11195482,"iexRealtimePrice":198.98,"iexRealtimeSize":200,"iexLastUpdated":1555352694198,"delayedPrice":199.04,"delayedPriceTime":1555351798306,"extendedPrice":198.57,"extendedChange":-0.41,"extendedChangePercent":-0.00206,"extendedPriceTime":1555335000460,"previousClose":198.87,"change":0.11,"changePercent":0.00055,"iexMarketPercent":0.029597653767832417,"iexVolume":331360,"avgTotalVolume":28954745,"iexBidPrice":198.96,"iexBidSize":200,"iexAskPrice":198.98,"iexAskSize":100,"marketCap":938246414400,"peRatio":16.22,"week52High":233.47,"week52Low":142,"ytdChange":0.259859}
 TOP       data: [{"symbol":"SPY","sector":"miscellaneous","securityType":"et",
 "bidPrice":289.8300,"bidSize":100,"askPrice":289.8400,"askSize":500,"lastUpdated":1555352503111,"lastSalePrice":289.8300,"lastSaleSize":1,"lastSaleTime":1555352491568,"volume":563665,"seq":144387}]
*/

  getIEXStaticPart: function (s) {
    var me = this;
    return new Ext.Promise(function (resolve, reject) {
      if (me.symbolsCommon[s]) {
        resolve(me.symbolsCommon[s]);
      } else {
        if(!me.symbolsCommon) {
          me.symbolsCommon = {};
        }
        if (CONTROLLER.isIEXPremium()){
               me.symbolsCommon[s]={iexGet:true,
          src :'iex'};
          resolve(me.symbolsCommon[s]);
          return;
        }
        var req = CONTROLLER.getIEXUrl('stock/' + s + '/quote', '');
        top.tools.Util.request(req).then(
           function (request) {
             try {
               json = JSON.parse(request.currentTarget.response);
             } catch(err) {
               console.log('getIEXStaticPart ERROR', err, request.currentTarget.response);
               resolve({});
               return;
             }
             me.symbolsCommon[s] = {};
             Ext.iterate(me.mapIEX, function (key, value) {
               me.symbolsCommon[s][value]= json[key]
             });
             me.symbolsCommon[s].iexGet =true;
             me.symbolsCommon[s].src = 'iex';
             resolve(me.symbolsCommon[s])
           }, function() { resolve({})})
      }

    }, function () {
      resolve({})
    })
  },

  updateFromServerEvents: function(changes, skipConvert) {
    var me = this;
   console.log('changes>>>', changes);
    function dateToMMDDhhmmss(date) {
      function pad(num) {
        num = num + '';
        return num.length < 2 ? '0' + num : num;
      }
      var a= //date.getFullYear() + '/' +
         pad(date.getMonth() + 1) + '-' +
         pad(date.getDate()) + ' ' +
         pad(date.getHours()) + ':' +
         pad(date.getMinutes()) + ':' +
         pad(date.getSeconds());
      return a;
    }
    function mapFromIEX(data) {
      var row = { iex: true},
          isIEXv2 = CONTROLLER.isIEXPremium();
      Ext.iterate(data, function (key, value) {
        const f = isIEXv2 ? me.mapIEXv2[key] : me.mapIEX2[key];
        if (f) {
          row[f] = value;
          if (key === 'lastSaleTime'){
            row[f] = dateToMMDDhhmmss(new Date(row[f]))

          }
          if (key === 'changePercent') {
              row[f] = Math.round( 10000*row[f])/100
          }
        } else {
        //  row[key] = value;
        }
      });
      return row;
    }

      me.processing = true;
      var s = me.getUrl();
      var keyIndex = me.getKeyIndex();
      changes.forEach(function (json) {
        if (!skipConvert) {
          json = mapFromIEX(json);
          json.iexSSE = true;
        } else {
        }
        var symbol = json[keyIndex];
        if (me.data[symbol] && ((me.data[symbol].iexGet && json.iexSSE) ||
           (json.iexGet &&  me.data[symbol].iexSSE))){
          if (json.iexGet)  {
            json.Change = Math.round(1000000*(me.data[symbol].LastTradePrice - json.Close))/1000000;
            json.ChangePercent = json.Close > 0 ? Math.round(100000*json.Change/json.Close)/1000 : 0
          } else if (json.LastTradePrice) {
            json.Change =  Math.round(1000000*(json.LastTradePrice - me.data[symbol].Close ))/1000000;
            json.ChangePercent = me.data[symbol].Close > 0 ? Math.round(100000*json.Change/me.data[symbol].Close)/1000 : 0
          }
        }
        if (me.lastSymbols && me.lastSymbols.indexOf('+' + json.Symbol) >= 0) {
          var indData = me.data[symbol],
             rowChanges = [];
          if (indData) {
            if (skipConvert) {
              Ext.iterate(json, function (key, value) {
                var v = json[key];
                rowChanges.push([key, v, indData[key]]);
                indData[key] = v;
              })
            } else {
              Ext.iterate(json, function (key, value) {//search in fields
                var v = indData[key];
                if (v != value && (!(isNaN(v) && isNaN(value)) ||  key=== 'LastTradeTime' )) {
                    rowChanges.push([key, value, v]);
                    indData[key] = value;
                }
              });
            }
          } else {//key absent, add new key

            me.data[symbol] = json;
               me.data[symbol].yahoo =  CONTROLLER.isYahoo(symbol);
               if (!me.data[symbol].Name) {
                 var parts = symbol.split(':');
                 me.data[symbol].Name = parts.length == 2 && parts[1] ==='FX' ?
                     parts[0].slice(0, 3) + " / " + parts[0].slice(3) :  parts[0];
               }
               me.processCallback([json], false);
          }
          if (rowChanges.length > 0 && me.processCallback && !me.stopped) {
            me.processCallback([{row: symbol, data: rowChanges}], true);

          }
        }
      });
      me.processing = false;


  },

  processNext: function () {
    var me = this, lastRequest = Date.now();

    function mapFromIEX(data) {
      var row = {iex: true},
          isIEXv2 = CONTROLLER.isIEXPremium();
      Ext.iterate(data, function (key, value) {
        if ((f = isIEXv2 ? me.mapIEXv2[key] : me.mapIEX2[key])) {

          row[f] = value;
        }
      });
      return row;
    }

    function process(changes) {
      me.processing = true;
      var s = me.getUrl();
      var symbols = s.length > 1 ? s.substr(1).split('+') : '';
      var keyIndex = me.getKeyIndex();
      changes.forEach(function (json) {
        json = mapFromIEX(json);
        if (me.lastSymbols && me.lastSymbols.indexOf('+' + json.Symbol) >= 0) {
          var ind = me.keyMap[json[keyIndex]],
             rowChanges = [];
          if (ind >= 0) {
            Ext.iterate(me.data[ind], function (key, value) {//search in fields
              if (key.indexOf('delta_') != 0) {
                var v = json[key];
                if (v != value && !(isNaN(v) && isNaN(value))) {
                  rowChanges.push([key, v, me.data[ind][key]]);
                  me.data[ind][key] = v;
                }
              }
            });
          } else {//key absent, add new key
            if (me.symbolsCommon[json[keyIndex]]) {
              Ext.apply(json, me.symbolsCommon[json[keyIndex]])
            }
            me.data.push(json);
            me.keyMap[json[keyIndex]] = me.data.length - 1;
            me.processCallback([json], false);
          }
          if (rowChanges.length > 0 && me.processCallback && !me.stopped) {
            me.processCallback([{row: json[keyIndex], data: rowChanges}], true);
          }
        }
      });
      me.processing = false;
    }



    function next() {
      var d = Date.now() - lastRequest, del = 50;
      if (me.stopped || me.timer > 0) return;
      if (d < del) {
        me.timer = Ext.Function.defer(function () {
          me.timer = 0;
          if (!me.stopped) {
            process.call(me);
          }
        }, del - d);
      } else {
        process();
      }

    }

    me.stopped = false;
    if (me.getHasSymbols()) {

      process();
    }

  },

  processField: function (v, fieldObj) {
    if (v === "N/A") {
      v = '';
    } else {
      if (fieldObj.type === 'float' && v !== '') {
        v = parseFloat(v);
      }
    }
    return v;
  },



  start: function (pars, callback, appendCallback) {
    var me = this;
    if (pars) {
      me.setConfig(pars);
    }
    me.processCallback = callback;
    me.processAppendCallback = appendCallback
    //$$$me.processNext();
    //me.resume(me.getpars.symbols, pars.fixSymbols, true);
  },

  getFixKey: function (rec) {
    return rec.security.server + '_' + rec.Symbol;
  },

  subscribeFixSymbol: function (fixSymbolObj, fix) {
    var me = this;
    var def = new Ext.Deferred();

    if (!fix) {
      def.resolve(false);
    } else {
      CONTROLLER.fix.getSecurityByKey(fixSymbolObj.server, fixSymbolObj.Symbol).then(
          function (security) {
            var rec = {};
            if (!security) {
              console.log('FIX security is absent ' + fixSymbolObj.Symbol);
              rec.fixSymbolObj = fixSymbolObj;
              rec.security = {server: fix.sessionName};
              rec.src = fixSymbolObj.src;
              rec.Symbol = fixSymbolObj.Symbol;

              me.keyMapFix[me.getKey(fixSymbolObj)] = rec;
             // def.resolve(rec);*/
              def.resolve(false);
            } else {
              var key = me.getKey(fixSymbolObj);
              me.fixKeysActive[key] = 1;
              security.server = fix.sessionName;
              security.exchange = fixSymbolObj.exchange;
              me.outgoingSeqNum++;
              me.MDReqID[key] = 'dsv_' + fix.sessionName + '_' + me.outgoingSeqNum;
              var msg = {
                35: 'V',
                //100: fixSymbolObj.exchange,
                groupInstruments: [{146: 1},// instrument number
                  {55: fixSymbolObj.Symbol},
                  {48: security[48]},
                  {22: security[22]}],


                262: me.MDReqID[key],
                263: 1,//FIX::SubscriptionRequestType_SNAPSHOTUPDATE
                264: 1, //Depth
                265: 0, //Fullrefresh
                266: 'Y',
                group2: [
                  {267: 9},
                  {269: 0},//Bid
                  {269: 1},//Offer
                  {269: 2},//Trade
                  {269: 3},//Index
                  {269: 4},//Opening
                  {269: 5},//Closing
                  {269: 'A'},//Imbalance
                  {269: 'B'},//Trade Volume
                  {269: 'C'}]//Opnen Interest
              };
              for (var k in me.mapFIXSecurity) {
                rec[me.mapFIXSecurity[k]] = security[k];
              }
              rec.Exchange = fixSymbolObj.exchange;
              rec.security = security;
              rec.src = fixSymbolObj.src;
              me.keyMapFix[me.getFixKey(rec)] = rec;
              fix.send(msg);
              if (me.onWSubscribers.indexOf(fix.sessionName) < 0) {
                me.onWSubscribers.push(fix);
                fix.on('msg_W', me.onW, me);
                fix.on('msg_Y', me.onY, me);
                fix.on('msg_Y', me.onf, me);
                //  fix.on('socketconnect', me.onSocketconnect);
                //  fix.on('socketdisconnect', me.onSocketdisconnect);

              }
              // me.securityStatusRequest(security, fixSymbolObj, fix)
              def.resolve(rec);
            }
          }
      )
    }
    return def.promise;
  },

  unsubscribeFix: function (fixSymbolObj){
    var me = this;
    var fix = CONTROLLER.fix.getSession(fixSymbolObj.server);
    if (!fix){
      return;
    }
    CONTROLLER.fix.getSecurityByKey( fixSymbolObj.server, fixSymbolObj.Symbol).then(
        function (security) {
          var key = me.getKey(fixSymbolObj);
          delete me.fixKeysActive[key];

          me.outgoingSeqNum++;
          var msg = {
            35: 'V',
            //100: fixSymbolObj.exchange,
            groupInstruments: [{146: 1},// instrument number
              {55: fixSymbolObj.Symbol},
              {48: security[48]},
              {22: security[22]}],


            262: me.MDReqID[key], //'dsv_' + fix.sessionName + '_' + me.outgoingSeqNum,
            263: 2,//FIX::SubscriptionRequestType_SNAPSHOTUPDATE
            264: 1, //Depth
            265: 0, //Fullrefresh
            266: 'Y',
            group2: [
              {267: 9},
              {269: 0},//Bid
              {269: 1},//Offer
              {269: 2},//Trade
              {269: 3},//Index
              {269: 4},//Opening
              {269: 5},//Closing
              {269: 'A'},//Imbalance
              {269: 'B'},//Trade Volume
              {269: 'C'}]//Opnen Interest
          };
          fix.send(msg);
          delete me.MDReqID[key];
        })
  },

  securityStatusRequest: function (security, fixSymbolObj, fix) {
    me.outgoingSeqNum++;
    var msg = {
      35: 'e',
      324: 'e_' + me.outgoingSeqNum,
      243: 1, //Snapshot + Updates (Subscribe)
      48: security[48],
      22: security[22],
      55: fixSymbolObj.Symbol,
    };
    fix.send(msg);
  },

  onW: function (msg, fix) {
    if (msg[262].indexOf('dsv_') !== 0) {
      return
    }
    var me = this, rec, mapMDEntry = {
      0: 'Bid',
      1: 'Ask',
      2: ['LastTradePrice', 'LastTradeVolume', null],
      4: 'Open',
      5: 'Close',
      'B': [null, 'Volume']
    };
    //check that fix symbil actual //as far unsubscribe is not work
    var fixKey = fix.sessionName + '_' + msg[48];
  //  console.log('$$$oNW:', fixKey, msg );
    if (!me.keyMapFix[fixKey]  || !me.keyMapFix[fixKey].security  || !me.fixKeysActive[fixKey]) {
      return;
    }
    var secObj = CONTROLLER.fix.getSecurityObj(fix.sessionName, msg[30], msg[48]);
    if (secObj) {

      rec = me.keyMapFix[fixKey];
    }
    var changes = [];

    function setChanges(nm, val) {
      if (!rec[nm] || rec[nm] != val) {
        changes.push([nm, val, rec[nm]]);
       // if (!rec[nm]) {
          rec[nm] = val;
       // }
      }
    }

    if (rec) {
      var mdEntries = msg[268];
      mdEntries.forEach(function (d) {
        var name = mapMDEntry[d[269]];
        if (name) {
          if (typeof name === 'string') {
            setChanges(name, d[270]);
            if (d[271]) {
              setChanges(name + 'Size', d[271]);
            }
          } else {
            if (name[0] && d[270]) {
              setChanges(name[0], d[270]);
            }
            if (name[1] && d[271]) {
              setChanges(name[1], d[271]);
            }
            if (name[2] && d[272]) {
              setChanges(name[2], d[272]);
            }
          }
        }
      });
      if (me.processCallback && !me.stopped) {
       // console.log('onW', changes, fixKey);
        me.processCallback({data: changes, fixKey: fixKey}, true);
      }
    } else {
      console.log('RECORD NOT DETECTED!');
    }
  },

  onY: function (msg) {
    var reason = CONTROLLER.fix.getFieldEnumValue(281, msg[281]);
    CONTROLLER.showNotification(reason, 'FIX Server', msg[58], 5000)

    //String subscriptionID = safe_get_value(msg, FIX::FIELD::MDReqID).c_str();
    //Parent()->Router().RemoveSubsription(subscriptionID, this, SessionID(), false);

  },

  onf: function (msg, fix) {
    console.log(msg);
  },

  sessionReady: function(sessionName) {
    var me = this;
    console.log('sessionReady', sessionName);
    if (!me.stopped) {
      me.processFix(true);
    }
  },
  sessionClosed: function(sessionName) {
    var me = this;
    console.log('sessionClosed', sessionName);
    var disabledFixKeys = Object.keys(me.keyMapFix).filter(function(k){ return k.indexOf( sessionName+'_') ===0});
    if (me.processCallback && !me.stopped) {
      console.log('disabledFixKeys', disabledFixKeys);
      disabledFixKeys.map( function(key){
        var item = me.keyMapFix[key];
        delete me.fixKeysActive[key]
      });
    //      me.processCallback({data: changes, fixKey: fixKey}, true);
    }
  },
  stop: function () {
    var me = this;
    me.stopped = true;
    if (me.timer > 0) {
      clearTimeout(me.timer);
    }
    this.IEXSE.stop();
    me.data = [];
    Object.keys(me.fixKeysActive).forEach(function (activeKey) {
       var ar = activeKey.split('_');
        console.log('FIX UNSUBSCRIBE =========> ', activeKey);
        me.unsubscribeFix({server: ar[0], Symbol: ar[1]});
    });
    me.keyMap = {};
    me.keyMapFix = {};
    me.lastSymbols = '';
    me.lastFixSymbolsLength = -1;
    me.fixKeysActive={};
    me.onWSubscribers.forEach(function (f) {
      var fix = CONTROLLER.fix.getSession(f);
      if (fix) {
        fix.un('msg_W', me.onW, me);
        fix.un('msg_Y', me.onY, me);
        fix.un('msg_f', me.onf, me);
      }
    });

  }
});
//
