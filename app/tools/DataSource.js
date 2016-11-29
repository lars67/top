Ext.define('top.tools.DataSource', {
    extend: 'Ext.util.Observable',

    requires: [
        'Ext.util.TaskManager',
        'top.tools.YQLRequest'
    ],

    config: {
        url: '',
        path: '',
        query: '',
        delay: 10000,
        infinity: true,
        staticUrlPart: '',
        dataExtractor:null,
        prepareValue:null,
        hasSymbols: false,
        keyIndex: 5,
        fixSymbols: []
    },

    stopped:false,
    data: [],
    fixData:[],
    keyMap : {},
    keyMapFix : {},
    needResumeYahoo: true,
    onWSubscribers: [], //array of fix session on which subscribed
    outgoingSeqNum: 0,
    mapSecFromYahoo : {
        15: 'Currency',
        22: 'SecurityIdSource',
        48: 'SecurityId',
        55: 'Symbol',
        106: 'Issuer',
        107: 'Name'},

    constructor: function(config){
        this.initConfig(config);
    },

    lastSymbols :'',
    lastFixSymbolsLength:0,
    resume: function(symbols, fixSymbols, isNew){
        console.log('RESUME '+symbols+'| ', fixSymbols.length+'=>'+this.stopped+' '+this.processing);
        var symbolsChanged = this.lastSymbols != symbols;
        var fixSymbolsChanged = this.lastFixSymbolsLength != fixSymbols.length;
        this.setHasSymbols(symbols.length > 0);
        this.setFixSymbols(fixSymbols);
        this.lastSymbols = symbols;
        this.lastFixSymbolsLength = fixSymbols.length;
        //if(this.stopped ) {

            if (symbolsChanged) {
                this.keyMap = {};
                this.data = [];
                if(this.timer>0){
                    clearTimeout(this.timer);
                    this.timer = 0;
                }
                this.needResumeYahoo = true;
                if (!this.processing){
                    this.processNext()
                } else{
                    this.needResume = true;
                }
            }
            if (fixSymbolsChanged) {
                this.processFix();
            }
//        }

    },

    spliceUrl:function(key, newUrl) {
        var ind,
            me = this,
            ar = me.getUrl().split('+');
        if(me.timer>0){
            clearTimeout(me.timer);
            me.timer = 0;
        }
        var ind = me.keyMap[key];
        me.data.splice(ind, 1);
        delete me.keyMap[key];
        Ext.iterate(me.keyMap, function(k) {
            if (me.keyMap[k] > ind) {
                me.keyMap[k] = me.keyMap[k] - 1;
            }
        })
        me.setUrl(newUrl);
        if (!me.processing){
            me.processNext()
        } else{
            me.skipRequestData = true;
        }
    },
    appendUrl:function(key, newUrl) {
        var ind,
            me = this;
        if(me.timer>0){
            clearTimeout(me.timer);
            me.timer = 0;
        }
     //   me.data.push({Symbol:key});
       // me.keyMap[key] = me.data.length - 1;
            me.setUrl(newUrl);
        if (!me.processing){
            me.processNext()
        } else{
            me.skipRequestData = true;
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
        function process(){
            if(me.processing) {
                return;
            }
            var r = Ext.create('top.tools.YQLRequest'),
                req = me.getUrl(),
                xpath = me.getPath();
            if (xpath) {
                req+=' and xpath="' + xpath + '"';
            }

            lastRequest = Date.now();
            me.processing = true;
            //console.log('DS.process '+ top.tools.Util.timeNow())
            r.get(req, function (result) {
                if (!result || result.error) {
                    console.log('!!!!!!!!!!!!!!!!Result');
                    me.processing = false;
                    next();
                    return;
                }
                var ar = result.results || result.query.results;
                if (ar && ar.row ) {
                        if (ar.row[0] && ar.row[0].col0.indexOf('<') >=0) {
                            console.log('wrong answer');
                            me.processing = false;
                            next(3000);
                            return;
                        }
                        var keyIndex = me.getKeyIndex(),
                        newData = !!me._dataExtractor && ar ? me.getDataExtractor()(ar) : ar,
                        prepareValueFun = me.getPrepareValue();



                    if (!newData) {
                        next();
                    } else if (!me.stopped) {
                        if (!me.needResumeYahoo) {
                            var changes = [];
                            Ext.each(newData, function (r, index) {
                                var ind = me.keyMap[r[keyIndex]], //get row
                                    rowChanges = [];
                                if (ind >= 0) {
                                    Ext.iterate(me.data[ind], function (key, value) {//search in fields
                                        if(key.indexOf('delta_')!=0) {
                                            var v = prepareValueFun ? prepareValueFun(r[key], key) : r[key];
                                            if (v != value && !(isNaN(v) && isNaN(value))) {
                                                rowChanges.push([key, v, me.data[ind][key]]);
                                                me.data[ind][key] = v;
                                            }
                                        }
                                    });
                                } else {
                                    //key absent, add new key
                                    me.data.push(r);
                                    me.keyMap[r[keyIndex]] = me.data.length - 1;
                                    if (me.processAppendCallback) {
                                        me.processAppendCallback(r);

                                    }
                                }
                                if (rowChanges.length > 0) {
                                    changes.push({row: r[keyIndex], data: rowChanges})
                                }
                            });
                            if (me.processCallback && !me.stopped) {
                                if (me.processCallback(changes, true)) {
                                    next()
                                }
                            }

                        } else {
                            me.needResumeYahoo = false;
                             console.log('me.needResumeYahoo = false');
                            if (!me.skipRequestData){
                                Ext.each(newData, function (r, index) {
                                    me.keyMap[r[keyIndex]] = index;
                                    me.data.push(r);//contain store objects really
                                });
                                if (me.processCallback && !me.stopped) {
                                    if (me.processCallback(me.data, false, true)) {
                                        next();
                                    }
                                }
                            } else {
                                me.skipRequestData = false;
                            }

                        }

                    }
                    me.processing = false;
                    if (me.needResume) {
                        me.needResume = false;
                        console.log('need restore done processNext');
                        me.processNext();
                    } else {
                        next();
                    }


                }
            }, me.getStaticUrlPart());

            //       callback(marketgrid.tools.StockSymbols.stockSymbols[id]);
        }
        function next(delay){
            if (me.stopped || me.timer > 0) return;
            var d = Date.now() - lastRequest, del= delay || me.getDelay();
            if (d < del) {
                me.timer = Ext.Function.defer(function () {
                    me.timer = 0;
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
      //return  rec.security.server +'_' +rec.security[48];
        return  rec.security.server +'_' +rec.security.exchange+'_'+rec.Symbol;
    },
    subscribeFixSymbol: function(fixSymbolObj, fix) {
        var me = this;
        //var key = fixSymbolObj.Symbol +'_' + fixSymbolObj.server+ ' _'+fixSymbolObj.exchange:
        var def = new Ext.Deferred();
        if (!fix) {
            def.resolve(false);
        } else {
            CONTROLLER.fix.getSecurityByKey(fix.getMarketKey(fixSymbolObj.exchange), fixSymbolObj.Symbol).then(
                function (security) {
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
