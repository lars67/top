Ext.define('top.tools.DataSource', {
    extend: 'Ext.util.Observable',

    requires: [
        'Ext.util.TaskManager',
        'top.tools.YQLRequest'
    ],

    config: {
        url: '',
        urlYahoo: '',
        path: '',
        query: '',
        delay: 10000,
        infinity: true,
        staticUrlPart: '',
        dataExtractor:null,
        prepareValue:null,
        hasSymbols: false,
        hasSymbolsYahoo: false,
        keyIndex: 5,
        fixSymbols: []
    },

    stopped:false,
    data: [],
    dataYahoo: [],
    fixData:[],
    keyMap : {},
    keyMapYahoo : {},
    keyMapFix : {},
    onWSubscribers: [], //array of fix session on which subscribed
    outgoingSeqNum: 0,
    mapSecFromYahoo : {
        15: 'Currency',
        22: 'SecurityIdSource',
        48: 'SecurityId',
        55: 'Symbol',
        106: 'Issuer',
        107: 'Name'},


    mapIEX: {
        "symbol": "Symbol",
        "companyName": "Name",
        "primaryExchange": "StockExchange",
        //"calculationPrice": "tops",
        "iexRealtimePrice": "LastTradePrice",
        "iexRealtimeSize": "LastTradeVolume",
        //"iexLastUpdated": 1498748839398,
        //"delayedPrice": 144.41,
        //"delayedPriceTime": 1498748005359,
        "previousClose": "Close",
        "change": "Change",
        "changePercent": "ChangePercent",
        //"iexMarketPercent": 0.00948,
        "iexVolume": "Volume",
       // "avgTotalVolume": 29623234,
        "iexBidPrice": "Bid",
        "iexBidSize": "BidSize",
        "iexAskPrice": "Ask",
        "iexAskSize": "AskSize",
      //  "marketCap": 751627174400,
       // "peRatio": 16.86,
       // "week52High": 156.65,
        //"week52Low": 93.63
    },
    constructor: function(config){
        this.initConfig(config);
    },

    lastSymbols :'',
    lastSymbolsYahoo :'',
    lastFixSymbolsLength:0,
    resume: function(symbols, symbolsYahoo, fixSymbols, isNew){ //isNew reopen
        console.log('DS.RESUME '+symbols+'| '+symbolsYahoo+ '| '+ fixSymbols.length+'=>'+this.stopped+' '+this.processing);
        this.setUrl(symbols);
        this.setUrlYahoo(symbolsYahoo);
        this.setHasSymbols(symbols.length > 0);
        this.setHasSymbolsYahoo(symbolsYahoo.length > 0);
        this.setFixSymbols(fixSymbols);
        var symbolsChanged = this.lastSymbols != symbols  || (isNew && this.getHasSymbols());
        var symbolsYahooChanged = this.lastSymbolsYahoo != symbolsYahoo || (isNew && this.getHasSymbolsYahoo());
        var fixSymbolsChanged = this.lastFixSymbolsLength != fixSymbols.length  || (isNew && fixSymbols.length > 0);

        this.lastSymbols = symbols;
        this.lastSymbolsYahoo = symbolsYahoo;
        this.lastFixSymbolsLength = fixSymbols.length;
            if (symbolsChanged) {
                this.keyMap = {};
                this.data = [];
                if (this.timer > 0) {
                    clearTimeout(this.timer);
                    this.timer = 0;
                }
                if (!this.processing) {
                    this.processNext()
                } else {
                    this.needResume = true;
                }
            }
            if (symbolsYahooChanged) {

                this.keyMapYahoo = {};
                this.dataYahoo = [];
                if(this.timerYahoo>0){
                    clearTimeout(this.timerYahoo);
                    this.timerYahoo = 0;
                }
                if (!this.processingYahoo){
                    this.processNextYahoo()
                } else{
                    this.needResumeYahoo = true;
                }
            }
            if (fixSymbolsChanged) {
                this.processFix();
            }
    },

    processFix: function() {
        var me = this, fixRecs = [], fixSymbols = me.getFixSymbols();
        me.stopped = false;
        if (fixSymbols.length > 0) {
         //   console.log('set fixSymbols'+fixSymbols.length);
            fixSymbols.forEach(function (fixSymbolObj) {
                var fix = CONTROLLER.fix.getSession(fixSymbolObj.server);
                fixRecs.push(me.subscribeFixSymbol(fixSymbolObj, fix));

            });
            Ext.Deferred.all(fixRecs).then (
                function(recs){
                    recs = _.filter(recs,function(r){
                        return r;
                    });
                    if (me.processCallback && !me.stopped) {
                        me.processCallback(recs, false, true);
                    }
                    me.fixData = [].concat(recs);
                }
            )
        }
    },

    processNext:function() {
        var me = this, lastRequest = Date.now();

        function mapFromIEX(data) {
            var row = {Currency:'USD', country:'United States', iex:true};
            Ext.iterate(data, function (key, value) {

                if ((f = me.mapIEX[key])){
                    row[f] = value;
                } else {

                }
            })
            return row;
        }

        function process(){
            console.log('$$$DS process() '+me.processing);

            if(me.processing) {
                return;
            }
            lastRequest = Date.now();
            me.processing = true;
            var s = me.getUrl();
            var symbols = s.length > 1 ? s.substr(1).split('+') : '';
            var processed = 0;
            var keyIndex = me.getKeyIndex();
            var reqs = symbols.map( function(s) {
                console.log('$$$DS send request ' +s);
                return top.tools.Util.request('https://api.iextrading.com/1.0/stock/'+s+'/quote'). then (
                    function (request) {
                        processed++;
                        var json = '';
                        try {
                            json = JSON.parse(request.currentTarget.response)
                            json = mapFromIEX(json);
                            if (me.lastSymbols && me.lastSymbols.indexOf('+' + json.Symbol) >= 0) {
                                console.log('$$$DS /request' + s);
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
                                    me.data.push(json);
                                    me.keyMap[json[keyIndex]] = me.data.length - 1;
                                    me.processCallback([json], false);
                                }
                                if (rowChanges.length > 0 && me.processCallback && !me.stopped) {
                                    me.processCallback([{row: json[keyIndex], data: rowChanges}], true);
                                }
                            }
                        } catch (er) {
                            console.log(er);
                        }

                    }, function() {
                        console.log('$$$DS /request reject' +s);
                        processed++;
                    })

            });
            Ext.Promise.all(reqs).then (
                function() {
                    console.log('$$$DS Ext.Deferred.all processed='+processed);
                    me.processing = false;
                    next();
                    /* if (me.needResume) {
                     me.needResume = false;
                     console.log('need restore done processNext');
                     me.processNext();
                     } else {
                     next();
                     }*/
                }
            )
        }
        function next(){
            var d = Date.now() - lastRequest, del= SETTINGS.iex.frequencyPrice *1000;
            console.log('$$$DS next me.timer='+me.timer +' delay='+d+' del='+del);
            if (me.stopped || me.timer > 0) return;
            if (d < del) {
                console.log('$$$DS start Timer');
                me.timer = Ext.Function.defer(function () {
                    me.timer = 0;
                    console.log('$$$DS stop Timer');
                    if (!me.stopped) {
                        process.call(me);
                    }
                }, del-d);
            } else {
                process();
            }

        }

        me.stopped = false;
        if (me.getHasSymbols()) {

            process();
        }

    },

    processField: function(v, fieldObj) {
        if (v === "N/A") {
            v = '';
        } else  {
            if (fieldObj.type === 'float' && v !== '') {
                v = parseFloat(v);
            }
        }
        return v;
    },

    processNextYahoo:function() {
        var me = this, lastRequest = Date.now();
        function process(){
            console.log('$$$DS Yahoo processNext() '+me.processing);

            if(me.processingYahoo) {
                return;
            }
            lastRequest = Date.now();
            var keyIndex = me.getKeyIndex();
            var s = me.getUrlYahoo();
            if (!s) {
                console.log('$$$DS Yahoo processNext() STOPPED ');
                return;
            }
            me.processingYahoo = true;
            top.tools.Util.request(SETTINGS.loginUrl+'/yahoo/quotes2?q='+s).then (
                    function(request) {
                        var data = JSON.parse(request.currentTarget.response).data;
                        data.forEach(function(json) {
                            var row = {};
                            top.model.YahooSymbolsModel.fields.forEach(function (f) {
                                if (f.c >= 0) {
                                    row[f.name] = me.processField(json[f.c], f);
                                }
                            })
                            row.src = 'yahoo';
                            console.log('$$$DS Yahoo /request done for' + s);
                            var ind = me.keyMapYahoo[row[keyIndex]],
                                rowChanges = [];
                            if (ind >= 0) {
                                Ext.iterate(me.dataYahoo[ind], function (key, value) {//search in fields
                                    if (key.indexOf('delta_') != 0) {
                                        var v = row[key];
                                        if (v != value && !(isNaN(v) && isNaN(value))) {
                                            rowChanges.push([key, v, me.dataYahoo[ind][key]]);
                                            me.dataYahoo[ind][key] = v;
                                        }
                                    }
                                });
                            } else {//key absent, add new key
                                me.dataYahoo.push(row);
                                me.keyMapYahoo[row[keyIndex]] = me.dataYahoo.length - 1;
                                me.processCallback([row], false);
                            }
                            if (rowChanges.length > 0 && me.processCallback && !me.stopped) {
                                me.processCallback([{row: row[keyIndex], data: rowChanges}], true);// {row:Symbol, [fld, new, old}
                            }
                        })
                        next();

                    }, function() {
                        console.log('$$$DS Yahoo /request reject');
                        next();
                    })

        }
        function next(){
            me.processingYahoo = false;
            var d = Date.now() - lastRequest, del= 10000;
           //console.log('$$$DS next me.timer='+me.timer +' delay='+d+' del='+del);
            if (me.stopped || me.timerYahoo > 0) return;
            if (d < del) {
                console.log('$$$DS Yahoo start timer');
                me.timerYahoo = Ext.Function.defer(function () {
                    me.timerYahoo = 0;
                    console.log('$$$DS Yahoo stop timer');
                    if (!me.stopped) {
                        process.call(me);
                    }
                }, del-d);
            } else {
                process();
            }

        }

        me.stopped = false;
        if (me.getHasSymbolsYahoo()) {

            process();
        }

    },


    start: function(pars, callback, appendCallback) {
        var me = this;
        if (pars) {
            me.setConfig(pars);
        }
        me.processCallback = callback;
        me.processAppendCallback = appendCallback
        //$$$me.processNext();
        //me.resume(me.getpars.symbols, pars.fixSymbols, true);
    },
    getFixKey: function(rec){
        return  rec.security.server +'_' +rec.security.exchange+'_'+rec.Symbol;
    },
    subscribeFixSymbol: function(fixSymbolObj, fix) {
        var me = this;
        //var key = fixSymbolObj.Symbol +'_' + fixSymbolObj.server+ ' _'+fixSymbolObj.exchange:
        var def = new Ext.Deferred();
        if (!fix) {
            console.log('FIX  is absent '+fixSymbolObj.Symbol);
            def.resolve(false);
        } else {
            CONTROLLER.fix.getSecurityByKey(fix.getMarketKey(fixSymbolObj.exchange), fixSymbolObj.Symbol).then(
                function (security) {
                    if (!security) {
                        console.log('FIX security is absent '+fixSymbolObj.Symbol);
                        def.resolve(false);
                    }
                    security.server = fix.sessionName;
                    security.exchange = fixSymbolObj.exchange;
                    me.outgoingSeqNum++;
                    var msg = {
                        35: 'V',
                        100: fixSymbolObj.exchange,
                        groupInstruments: [{146: 1},// instrument number
                            {48: security[48]},
                            {22: security[22]}],
                        262: 'dsv_' + fixSymbolObj.exchange + '_' + me.outgoingSeqNum,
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
                    }
                    var rec = {};
                    for (var k in me.mapSecFromYahoo) {
                        rec[me.mapSecFromYahoo[k]] = security[k];
                    }
                    rec.StockExchange = fixSymbolObj.exchange;
                    rec.security = security;

                    me.keyMapFix[me.getFixKey(rec)] = rec;
                    fix.send(msg);
                    if (me.onWSubscribers.indexOf(fix.sessionName) < 0) {
                        me.onWSubscribers.push(fix);
                        fix.on('msg_W', me.onW, me);
                        fix.on('msg_Y', me.onY, me);
                        fix.on('msg_Y', me.onf, me);
                    }
                    // me.securityStatusRequest(security, fixSymbolObj, fix)
                    def.resolve(rec);
                }
            )
        }
        return def.promise;
    },

    securityStatusRequest:function(security, fixSymbolObj, fix){
        me.outgoingSeqNum++;
        var msg = {
            35: 'e',
            324: 'e_' + me.outgoingSeqNum,
            243: 1, //Snapshot + Updates (Subscribe)
            48: security[48],
            22: security[22],
            55: fixSymbolObj.Symbol,
            100: fixSymbolObj.exchange,
        };
        fix.send(msg);
    },

    onW : function(msg, fix){
        var me = this, rec, symbol, mapMDEntry = {0: 'Bid', 1: 'Ask', 2: ['LastTradePrice', 'LastTradeVolume', null], 4: 'Open', 5: 'Close', 'B': [null,'Volume']};
        //$$$var fixKey = fix.sessionName + '_' + msg[48];
        var secObj = CONTROLLER.fix.getSecurityObj(fix.sessionName, msg[30], msg[48]);
        if (secObj) {
            symbol = secObj[55];
            var fixKey = fix.sessionName + '_' + msg[30] + '_' + symbol;
            rec = me.keyMapFix[fixKey];
        }
        console.log('onW'+msg);
        var changes =[];

        function setChanges(nm, val){
            if(!rec[nm] || rec[nm] != val){
               changes.push([nm, val, rec[nm]]);
                if(!rec[nm]){
                    rec[nm] = val;
                }
            }
        }

        if (rec) {
            var mdEntries =  msg[268], prices = [];
            mdEntries.forEach(function (d) {
                var name = mapMDEntry[d[269]];
                if(name) {
                    if (typeof name === 'string'){
                        setChanges(name, d[270]);
                        if (d[271]) {
                            setChanges(name+'Size', d[271]);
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
            })
            if (me.processCallback && !me.stopped) {
                me.processCallback({data:changes, fixKey: fixKey  }, true);
            }
        } else {
            console.log('RECORD NOT DETECTED!');
        }
    },

    onY : function(msg, fix) {
        var reason = CONTROLLER.fix.getFieldEnumValue(281, msg[281]);
        CONTROLLER.showNotification(reason, 'FIX Server', msg[58], 5000)

        //String subscriptionID = safe_get_value(msg, FIX::FIELD::MDReqID).c_str();
        //Parent()->Router().RemoveSubsription(subscriptionID, this, SessionID(), false);

    },

    onf : function(msg, fix) {
        console.log('$$$$$$$$$$$$$$  f $$$$$$$$$$$$$$$$$$$$$');
        console.log(msg);
        console.log('$$$$$$$$$$$$$$$ /f $$$$$$$$$$$$$$$$$$$$');
    },

    stop: function(){
        var me = this;
        me.stopped = true;
        if (me.timer > 0){
            clearTimeout(me.timer);
        }
        me.data = [];
        me.fixData = [];
        me.keyMap = {};
        me.keyMapFix = {};
        me.lastSymbols = '';
        me.lastFixSymbolsLength = -1;
        me.onWSubscribers.forEach( function(f) {
            var fix = CONTROLLER.fix.getSession(f);
            if(fix){
                fix.un('msg_W', me.onW, me);
                fix.un('msg_Y', me.onY, me);
                fix.un('msg_f', me.onf, me);
            }
        });

    }
});
