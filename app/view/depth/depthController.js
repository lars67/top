Ext.define('top.view.depth.depthController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.depth',
    requires: [],

    mixins: {
        tabhelper: 'top.mixins.TabHelper'
    },
    tabsName: 'depthtabs',
    renameTabToSymbol: true,

    fields: ["Bid", "BidSize", "Chart", "Ask", "AskSize"],
    defaultColumns: ["Bid", "BidSize", "Chart", "Ask", "AskSize"],


    defaultColumnsProp: {
        Bid: {type: 'float', flex: 1, width: 60},
        BidSize: {type: 'float', flex: 1, width: 60},
        Ask: {type: 'float', flex: 1, width: 60},
        AskSize: {type: 'float', flex: 1, width: 60},
        Chart: {
            width: 115,
            type: '',
            align: 'center'
        }
    },


    init: function () {
        var me = this;
        me.mixins.tabhelper.init(me);
        me.lastIEXSymbol = '';
        me.marketDataService = Ext.create('top.service.fix.MarketDataRequest');
        me.onSubscribeBinded = me.onSubscribe.bind(me);
        me.marketDataService.subscibeCallback = me.onSubscribeBinded;
        me.iexBookSubscriber = me.iexBookSubscriber.bind(me);
        if (me.view.isWindowed) {
            WINDOWSMNG.on('marketgrid_row_change', me.marketgridRowChange, this);
            WINDOWSMNG.on('portfolio_content_row_change', this.marketgridRowChange, this);
        }
        me.iexBookSubscriber = me.iexBookSubscriber.bind(me);
    },

    getSnapshot: function () {
        var me = this,
            cols = [],
            view = this.getView();
        for (var j = 0; j < view.columns.length; j++) {
            cols.push({hidden: view.columns[j].hidden});
        }
        return this.view.getSnapshot(
            {
                tabs: me.view.tabs,
                columns: cols
            });
    },

    prepareGrid: function () {
        var me = this, view = me.view;
        view.columns = [];
        for (var j = 0; j < me.fields.length; j++) {
            var p = me.defaultColumnsProp[me.fields[j]];
            var t = p ? p.type : "string";
            var col = {
                text: me.fields[j],
                dataIndex: me.fields[j],
                hidden: me.defaultColumns.indexOf(me.fields[j]) < 0,
                type: t
            }
            if (Ext.isObject(me.defaultColumnsProp[me.fields[j]]))
                Ext.apply(col, me.defaultColumnsProp[me.fields[j]]);
            if (view.config.columns)
                Ext.apply(col, view.config.columns[j])
            if (t == 'float' || t == 'int')
                col.align = 'right';
            if (t == 'float') {
                col.renderer = function (value, metaData, record, row, col, store, gridView) {
                    return value == 0 ? '' : parseFloat(value).toFixed(2);
                }
            } else if (t == '') {
                col.renderer = function (v, m, r) {
                    var va = r.data.Ask * r.data.AskSize,
                        vb = r.data.Bid * r.data.BidSize,
                        y1 = 100 * (me.bmax - vb) / (me.bmax + me.amax),
                        y2 = 100 * (va + me.bmax) / (me.bmax + me.amax);
                    return Ext.String.format('<div class="rl_progressbar-orderdepth-holder"><div class="rl_progressbar-orderdepth" style="left:{0}%; width:{1}%"></div>', y1, me.y0ab - y1) +
                        Ext.String.format('<div class="rl_progressbar-orderdepth2" style="left:{0}%; width:{1}%"></div></div>', me.y0ab, y2 - me.y0ab);
                };
            }
            view.columns.push(col);
        }

        var modelName = 'orderDepthModel' + Ext.id();
        Ext.define(modelName, {
            extend: 'Ext.data.Model', fields: getFields(me.fields)
        });

        view.store = {
            model: modelName,
            data: [],
        };

        ///loadorders
        function getFields(flds) {
            var fields = [];
            for (var j = 0; j < flds.length; j++) {
                var par = me.defaultColumnsProp[flds[j]]
                var f = {name: flds[j], type: par ? par.type : 'string'};
                //if (f.type == 'float') {
                //  f.sortType = 'asFloat';
                //}
                fields.push(f);
            }
            return fields;
        }

    },

    toggleDepthTab: function (container, button, pressed) {
        //console.log("User toggled the '" + button.text + "' button: " + (pressed ? 'on' : 'off'));
        if (pressed) {
            this.currentBtnTab = button;
            this.setTab(button.getText());
        } else {
            this.storeTab()
        }

    },

    setTab: function (tab) {
        var me = this;
        //tab - can be number - index in the me.tabs or
        if (typeof tab == 'string') {
            tab = _.findIndex(me.tabs, {name: tab});
        }
        if (me.currentTab) {
            me.currentTab.symbol = me.view.symbol;

        }
        me.storeTab();

        me.currentTab = me.tabs[tab];
        me.view.symbol = me.currentTab.symbol;
        me.record = me.view.record = me.currentTab.record;

        if (me.currentTab.record) {
            me.view.symbol = me.currentTab.record.Symbol;
            me.requestData(me.view.record);
        } else {
            me.view.symbol = '';
            me.view.store.loadData([]);
            me.view.setLoading(false);
        }
        me.lookupReference('btnDynamic').setPressed(!!me.currentTab.dynamic);
    },

    storeTab: function () {
        var me = this;
        if (me.currentTab) {
            if (me.record) {
                me.currentTab.record = me.record;
                me.currentTab.symbol = me.record.Symbol;
                if (me.record.iex) {
                    CONTROLLER.iexBook.unSubscribe(me.record.symbol, me.iexBookSubscriber)
                }
            }
            if (me.lookupReference('btnDynamic')) {
                me.currentTab.dynamic = me.lookupReference('btnDynamic').pressed;
            }
        }
    },

    clear: function () {
        // this.storeTab();
        this.record = null;
        this.cleared = true;
    },

    renderHandler: function () {
        var me = this;
        me.setTab(0);
        /* if (me.view.record) {
         me.record = me.view.record;
         me.view.record;
         me.requestData(me.record);
         } else {
         me.view.setLoading(false);
         }
         me.dynamic = !!me.view.dynamic;
         me.lookupReference('btnDynamic').setPressed(!!me.dynamic);*/

    },

    onCloseWin: function () {
        var me = this, view = me.getView();
        me.isStopped = true;
        if (this.view.isWindowed) {
            WINDOWSMNG.un('marketgrid_row_change', me.marketgridRowChange, me);
            WINDOWSMNG.on('portfolio_content_row_change', this.marketgridRowChange, me);
        }
        me.marketDataService.unsubscribe(me.onSubscribeBinded);
        if (me.lastIEXSymbol) {
            CONTROLLER.iexBook.unSubscribe(me.lastIEXSymbol, me.iexBookSubscriber)
        }
    },

    iexBookSubscriber: function (data) {
        var me = this, prices = [], amax = bmax = 0, vb, va;
        data.bids.forEach(function (b) {
            prices.push({Bid: b.price, BidSize: b.size, Ask: '', AskSize: ''});
            vb = b.price * b.size;
            if (bmax < vb) bmax = vb;
        })
        data.asks.forEach(function (a, i) {
            va = a.price * a.size;
            if (amax < va) amax = va;
            if (i < prices.length) {
                prices[i].Ask = a.price;
                prices[i].AskSize = a.size;
            } else {
                prices.push({Bid: '', BidSize: '', Ask: a.price, AskSize: a.size});
            }

            if (amax < va) amax = va;
        })

        me.bmax = bmax;
        me.amax = amax;

        me.y0ab = 100 * bmax / (amax + bmax);

        if (me.view && me.view.store) {
            me.view.store.loadData(prices);
            me.view.setLoading(false);
        }
    },

    requestData: function (record) {
        var me = this;
        if (record.src) {
            record.iex = record.src === 'iex';
        }

        me.record = record;
        me.view.symbol = record.Symbol;
        var tab = _.find(me.tabs, {name: me.currentTab.name});
        if (!me.currentBtnTab) {
            me.currentBtnTab = me.findTab(tab.name)
        }
        tab.name = me.checkNewName(me.view.symbol);
        tab.symbol = me.view.symbol;
        me.currentBtnTab.setText(tab.name);
        me.view.setLoading(true);
        me.setTitle();
        if (!me.record.security && me.record.src == 'iex') {
            CONTROLLER.iexBook.reSubscribe(me.lastIEXSymbol, record.Symbol, me.iexBookSubscriber);
            me.lastIEXSymbol = record.Symbol;
        } else if (me.record.src == 'fix' || me.record.security){
            if (me.lastIEXSymbol) {
                CONTROLLER.iexBook.unSubscribe(me.lastIEXSymbol, me.iexBookSubscriber);
                me.lastIEXSymbol = '';
            }
            me.marketDataService.send(record)
        } else {
            me.view.setLoading(false);
            if (me.lastIEXSymbol) {
                CONTROLLER.iexBook.unSubscribe(me.lastIEXSymbol, me.iexBookSubscriber);
                me.lastIEXSymbol = '';
            }

        }

    },

    lookupSymbolHandler: function (combo, record, eOpts) {
        if (record.data) {
            record.data.Symbol = record.data.symbol;

            this.requestData(record.data);
            combo.reset();
        }
    },


    marketgridRowChange: function (rowObj, id) {
        var me = this;
        if (!me.view.up('window') || !me.view.up('window').isVisible()) {
            return;
        }
        if (me.currentTab.dynamic) {
            me.requestData(rowObj.record);
        }
        me.masterRecord = rowObj.record;
    },


    setTitle: function () {
        var me = this,
            w = me.view.up('window');
        if (w) {
            w.setTitle('Depth ' + ( me.record ? me.record.Symbol : ''));
        }
    },

    setDynamic: function (value, symbol) {
        var me = this;
        me.currentTab.dynamic = value;
        if (value) {
            if (me.masterRecord) {
                me.requestData(me.masterRecord);
            }
        }
    },


    onSubscribe: function (data) {
        var me = this;
        if (!me.view) {
            Ext.defer(function () {
                me.onSubscribe(data);
            }, 100);
            return;
        }
        me.view.setLoading(false);
        if (typeof data == 'string') {
            CONTROLLER.showNotification(data, 'FIX Server', 'Error in FIX session creation', 3000);
            me.view.store.loadData([]);
        } else {
            //8=FIX.4.49=45735=W34=249=Fats Fast Market52=20160622-22:24:46.13256=CRIMEA22=430=XVIE48=AT0000644505262=mdr_XVIE_1268=15
            // 269=0270=90.006271=1
            // 269=0270=90.005271=1
            // 269=0270=90.004271=1
            // 269=0270=90.003271=1
            // 269=0270=90.002271=1
            // 269=0270=90.001271=1
            // 269=0270=90271=100
            // 269=1270=90.993 271=1
            // 269=1270=90.994271=1
            // 269=1270=90.995271=1269=1270=90.996271=1269=1270=90.997271=1269=1270=90.998271=1269=1270=90.999271=1269=1270=91271=10010=106
          console.log();
            var depths = data[268], prices = [], ind = 0,
                amax = bmax = 0, vb, va,
                bids = depths.filter(function(d){return d[269] == 0}),
                asks = depths.filter(function(d){return d[269] == 1}),
                maxLen = Math.max(bids.length, asks.length),
                prices = Array(maxLen).fill({}).map(function(){ return Object.assign({}, {Bid: '', BidSize: '', Ask: '', AskSize: ''})});
                prices.forEach(function (d, index) {
                 if (bids.length > index)    {
                   prices[index].Bid = bids[index][270];
                   prices[index].BidSize = bids[index][271]
                   vb = bids[index][270] * bids[index][271];
                   if (bmax < vb) bmax = vb;
                 }
                  if (asks.length > index)    {
                    prices[index].Ask = asks[index][270];
                    prices[index].AskSize = asks[index][271];
                    va = asks[index][270] * asks[index][271];
                    if (amax < va) amax = va;
                  }
                })

            me.bmax = bmax;
            me.amax = amax;
            me.y0ab = 100 * bmax / (amax + bmax);


            me.view.store.loadData(prices);
        }
    },


})

/*
 8=FIX.4.49=29635=W34=9749=Fats Fast Market52=20160622-07:13:38.80656=CITY22=430=XVIE48=AT0000644505262=~XVIE:R-34733268=10269=0270=90.008271=0269=1270=90.993271=1269=2270=90.007271=1269=4270=90.007269=5270=90.007269=6270=90.007269=7270=90.007269=8270=90.007269=B271=1269=C271=010=041
 8=FIX.4.49=50135=W34=9849=Fats Fast Market52=20160622-07:13:38.84156=CITY22=430=XVIE48=AT0000644505262=~XVIE:T-276268=17269=0270=90.008271=0269=0270=90.007271=1269=0270=90.006271=1269=0270=90.005271=1269=0270=90.004271=1269=0270=90.003271=1269=0270=90.002271=1269=0270=90.001271=1269=0270=90271=100269=1270=90.993271=1269=1270=90.994271=1269=1270=90.995271=1269=1270=90.996271=1269=1270=90.997271=1269=1270=90.998271=1269=1270=90.999271=1269=1270=91271=110=178

 8=FIX.4.49=16035=V34=10549=CITY52=20160622-06:22:36.60456=Fats Fast Market100=XVIE146=148=AT000064450522=4262=~XVIE:T-224263=1264=10265=0266=Y267=2269=0269=110=065
 8=FIX.4.49=15535=W34=11549=Fats Fast Market52=20160622-06:22:36.62956=CITY22=430=XVIE48=AT0000644505262=~XVIE:T-224268=2269=0270=90271=100269=1270=0271=010=074
 8=FIX.4.49=16035=V34=10649=CITY52=20160622-06:22:47.56156=Fats Fast Market100=XVIE146=148=AT000073000722=4262=~XVIE:T-213263=2264=10265=0266=Y267=2269=0269=110=062
 8=FIX.4.49=16035=V34=10749=CITY52=20160622-06:23:58.60656=Fats Fast Market100=XVIE146=148=AT000093750322=4262=~XVIE:T-225263=1264=10265=0266=Y267=2269=0269=110=078
 8=FIX.4.49=15235=W34=11649=Fats Fast Market52=20160622-06:23:58.63556=CITY22=430=XVIE48=AT0000937503262=~XVIE:T-225268=2269=0270=0271=0269=1270=0271=010=180
 8=FIX.4.49=16035=V34=10849=CITY52=20160622-06:24:07.55856=Fats Fast Market100=XVIE146=148=AT000064450522=4262=~XVIE:T-224263=2264=10265=0266=Y267=2269=0269=110=077
 8=FIX.4.49=16035=V34=10949=CITY52=20160622-06:24:21.14356=Fats Fast Market100=XVIE146=148=AT000064450522=4262=~XVIE:T-227263=1264=10265=0266=Y267=2269=0269=110=066
 8=FIX.4.49=15535=W34=11749=Fats Fast Market52=20160622-06:24:21.16756=CITY22=430=XVIE48=AT0000644505262=~XVIE:T-227268=2269=0270=90271=100269=1270=0271=010=072
 */