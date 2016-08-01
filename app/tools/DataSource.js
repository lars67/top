/**
 * Created by Victor on 30.06.2015.
 */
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
    keyMap : {},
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


    resume: function(symbols, fixSymbols){
        console.log('RESUME '+symbols+'| ', fixSymbols.length+'=>'+this.stopped+' '+this.processing);
        this.setHasSymbols(symbols.length > 0);
        this.setFixSymbols(fixSymbols);
        this.stop();



        if(this.stopped ) {
            this.keyMap = {};
            this.data = [];
            if(this.timer>0){
                clearTimeout(this.timer);
                this.timer =0;
            }
            this.needResumeYahoo = true;
            if (!this.processing){
                this.processNext()
            } else{
                this.needResume = true;
            }
        }

    },

    processNext:function() {
        var me = this, lastRequest = Date.now();
        function process(){
            if(me.processing) {
                // console.log('-->');
                return;
            }
            var r = Ext.create('top.tools.YQLRequest'),
                req = me.getUrl(),
                xpath = me.getPath();
            if (xpath) {
                req+=' and xpath="' + xpath + '"';
            }
            //console.log('run'+ req.substr(req.indexOf('?s='), 30));

            lastRequest = Date.now();
            me.processing = true;
            r.get(req, function (result) {

                if (!result || result.error) {
                    console.log('!!!!!!!!!!!!!!!!Result');
                    next();

                } else {
                    //console.log('response' + req.substr(req.indexOf('?s='), 30) + (me.data ? me.data.length : '---'));

                    // if (req.indexOf(me.getUrl())!=0){
                    //     console.log('!!!!!!!!!!!!!!!!url changed');
                    //     next();
                    // }
                    var ar = result.results || result.query.results,
                        keyIndex = me.getKeyIndex(),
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
                            Ext.each(newData, function (r, index) {
                                me.keyMap[r[keyIndex]] = index;
                                me.data.push(r);//contain store objects really
                            });
                            if (me.processCallback && !me.stopped) {
                                if (me.processCallback(me.data,false, true)) {
                                    next();
                                }
                            }
                            console.log(' keyMap filled%j', me.keyMap);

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
        function next(){
            if (me.stopped || me.timer > 0) return;
            var d = Date.now() - lastRequest, del= me.getDelay();
            if (d+100 < del) {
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
        processFix();

        function processFix(){
            var fixRecs = [], fixSymbols = me.getFixSymbols();
            if (fixSymbols.length > 0) {
                console.log('set fixSymbols'+fixSymbols.length);
                fixSymbols.forEach(function (fixSymbolObj) {
                    var fix = CONTROLLER.fix.getSession(fixSymbolObj.server);
                    fixRecs.push(me.subscribeFixSymbol(fixSymbolObj, fix));

                });
                Ext.Deferred.all(fixRecs).then (
                    function(recs){
                        console.log(recs);
                        if (me.processCallback && !me.stopped) {
                            me.processCallback(recs, false, true);
                        }
                        me.data.concat(recs);
                    }
                )
            }
        }
    },

    start: function(pars, callback, appendCallback) {
        var me = this;
        if (pars) {
            me.setConfig(pars);
        }
        me.processCallback = callback;
        me.processAppendCallback = appendCallback
        me.processNext();
    },
    getFixKey: function(rec){
      return rec.security.server +'_' +rec.security[48];
    },
    subscribeFixSymbol: function(fixSymbolObj, fix) {
        var me = this;
        //var key = fixSymbolObj.Symbol +'_' + fixSymbolObj.server+ ' _'+fixSymbolObj.exchange:
        var def = new Ext.Deferred();
        CONTROLLER.fix.getSecurityByKey(fix.getMarketKey(fixSymbolObj.exchange), fixSymbolObj.Symbol).then(
            function(security){
                security.server = fix.sessionName;
                security.exchange = fixSymbolObj.exchange;
                me.outgoingSeqNum++;
                var msg = {
                    35: 'V',
                    100: fixSymbolObj.exchange,
                    groupInstruments: [{146: 1},// instrument number
                        {48: security[48]},
                        {22: security[22]}],
                    262: 'dsv_'+ fixSymbolObj.exchange+ '_' + me.outgoingSeqNum ,
                    263: 1,//FIX::SubscriptionRequestType_SNAPSHOTUPDATE
                    264: 10, //Depth
                    265: 0, //Fullrefresh
                    266: 'Y',
                    group2: [
                        {267: 6},
                        {   269: 0},//Bid
                        {269: 1 },//Offer
                        {269: 2 },
                        {269: 4 },
                        {269: 5 },
                        {269: 'B'}]//Offer
                }
                var rec = {};
                for (var k in me.mapSecFromYahoo){
                    rec[me.mapSecFromYahoo[k]] = security[k];
                }
                rec.StockExchange = fixSymbolObj.exchange;
                rec.security = security;

                me.keyMap[me.getFixKey(rec)]= rec;
                fix.send(msg);
                if (me.onWSubscribers.indexOf(fix.sessionName)<0){
                    me.onWSubscribers.push(fix);
                    fix.on('msg_W', me.onW, me);
                    fix.on('msg_Y', me.onY, me);
                    fix.on('msg_Y', me.onf, me);
                }
               // me.securityStatusRequest(security, fixSymbolObj, fix)
                def.resolve(rec);
            }
        )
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
        var me = this, mapMDEntry = {0: 'Bid', 1: 'Ask', 2: 'Last', 4: 'Open', 5: 'Close', 'B': 'Volume'};
        var fixKey = fix.sessionName + '_' + msg[48];
        var rec = me.keyMap[fixKey];
        console.log('onW'+msg);
        var changes =[];

        function setChanges(nm, val){
            if(!rec[nm] || rec[nm] === val){
                changes.push([nm, val, rec[nm]]);
            }
        }

        if (rec) {
            var mdEntries =  msg[268], prices = [];
            mdEntries.forEach(function (d) {
                var name = mapMDEntry[d[269]];
                if(name) {
                    setChanges(name, d[270]);
                    setChanges(name+'Size', d[271]);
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
