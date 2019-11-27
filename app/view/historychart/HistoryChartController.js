Ext.define('top.view.historychart.HistoryChartController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.historychart',
    mixins: {
            tabhelper : 'top.mixins.TabHelper'
    },
    requires: [
        'top.service.Historical'
    ],
    tabsName:'charttabs',
    renameTabToSymbol: true,
    /**
     * Called when the view is createdif (this.chart) {
            this.setChartSize(this.chart, width, height - (this.view.showToolbar ? 40 : 0));
        }
     */
    init: function() {
        var me = this;
        me.historicalService = Ext.create('top.service.Historical');
        me.mixins.tabhelper.init(me);
        me.newsSymbolLoader = null;
        me.loadingSymbol = '';

        me.tryAddChart();


        Ext.defer(function(){
            //var store = me.lookupReference('lookupSymbol').getStore();
            //store.getProxy().setUrl(SETTINGS.loginUrl+'/top/lookup/');
            me.lookupReference('lookupSymbol').focus();
            if (me.view.isWindowed) {
                me.view.up('window').on('activate', me.onWindowActivate, me);
            }
        }, 1000);
        if (me.view.isWindowed) {
            WINDOWSMNG.on('marketgrid_row_change', me.marketgridRowChange, me);
            WINDOWSMNG.on('portfolio_content_row_change', this.marketgridRowChange, this);
            WINDOWSMNG.on('showNewsInChart_changed', me.showNewsInChartChanged, me);
            WINDOWSMNG.on('showTradesInChart_changed', me.showTradesInChartChanged, me);
        }
        me.TRADES = me.view.chartContainerName
    },

    getChartTrades: function(callback) {
        var me = this,
             params = {  underlying: me.view.symbol };
        if (SETTINGS.historyChart && SETTINGS.historyChart.showTradesInChart) {
          if (!me.psTrades) {
           if(CONTROLLER.getPSService()){
             me.psTrades = CONTROLLER.getPSObserver();
             me.psTrades.add(me.TRADES, params, me.onPSTrades.bind(me), 10000);
             callback && callback();
           } else {
             console.log('wait  PSService');
             Ext.defer(function(){
               me.getChartTrades(callback)
             }, 1000)
           }
            //$! });
          } else {
            me.psTrades.update(me.TRADES, params);
            callback && callback();
          }
        }
    },
   onPSTrades: function(trades) {
     var me = this;
     var points =  trades.map(function(trade, i){
       return {
         x:  top.tools.Util.toDate(trade.trade_time),
         text: Ext.String.format('Date:{0}<br/>' +
            'Price:{1}<br/>' +
            'Volume:{2}',
            trade.trade_time.split('T').shift(),
            Ext.util.Format.number(trade.price,'0.####'),
            Ext.util.Format.number(trade.volume,'0.####')),
         title:' ',
         shape: trade.side === 'S' ? 'url(resources/images/up_green.png)' : 'url(resources/images/down_red.png)'
       }

     });

     me.showFlags('flagTrades', points, false);
   },
    tryAddChart: function(){
        var me = this;
        if ( me.view.record) {
            me.currentRecord =me.view.record;
            if (me.currentRecord.data) {
                me.symbolSource = record.data.src;
            } else if (me.currentRecord.iex) {
                me.symbolSource = 'iex';
            }
        }
        function addChart(){
            if (Ext.get(me.view.chartContainerName)){
                if (me.view.symbol) {
                    if(!me.chart) {
                        me.addChart();
                    }
                    me.getChartData(me.view.symbol);
                } else {
                    me.view.setLoading(false);
                }
            } else if(!me.isStopped) {
                Ext.defer(addChart, 500);
            }
        }
        addChart();
    },


    toggleHChartTab: function(container, button, pressed) {
        //console.log("User toggled the '" + button.text + "' button: " + (pressed ? 'on' : 'off'));
        if (pressed) {
            this.currentBtnTab = button;
            this.setTab(button.getText());
        } else {
            this.storeTab()
        }

    },

    setTab:function(tab) {
        var me = this;
        //tab - can be number - index in the me.tabs or
        if (typeof tab == 'string') {
            tab = _.findIndex(me.tabs, {name: tab});
        }
        if (me.currentTab) {
            me.currentTab.symbol =  me.view.symbol;
        }
        me.clear();
        me.currentTab = me.tabs[tab];
        if(!me.currentTab.range ){
            me.currentTab.range='1y';
        }
        me.lookupReference('btnDynamic').setPressed(!!me.currentTab.dynamic);
        me.lookupReference('range').setValue(me.currentTab.range);
        me.view.symbol = me.currentTab.symbol;
        me.symbolSource = me.currentTab.symbolSource;
        me.lastChartType = me.currentTab.chartType;
        if (me.view.symbol) {
            if (me.chart) {
                me.getChartData(me.view.symbol);
            } else {
                me.tryAddChart();
            }
        } else if (me.chart) {
            me.getChartData(me.view.symbol);
        }
    },

    storeTab: function(){
        var me = this;
        if (me.currentTab) {
            me.currentTab.symbol =  me.view.symbol;
            me.currentTab.symbolSource =  me.symbolSource;
            me.currentTab.chartType = me.lastChartType;

            if (me.lookupReference('btnDynamic')) {
                me.currentTab.dynamic =  me.lookupReference('btnDynamic').pressed;
                me.currentTab.range =  me.lookupReference('range').getValue();

            }
        }
    },

    setRange:function(combo, rec) {
        var me = this;
        var range = rec.getData().value;
        if (range === 'reload') {
            me.reloadChartData();
            me.lookupReference('range').setValue(me.currentTab.range);
        } else {
            me.currentTab.range = range;
            me.lookupReference('range').setValue(me.currentTab.range);
            me.loadingSymbol = '';
            me.getChartData(me.view.symbol, true);
        }
    },

    setDynamic:function(value, symbol){
        this.currentTab.dynamic = value;
        if (symbol){
            var w = this.view.up('window');
            if (w){
                w.setTitle('Dynamic History Chart '+ CONTROLLER.sanitarize(symbol));
            }
            this.setChart(symbol);
        } else {
            if (me.masterSymbol){
                me.setChart(me.masterSymbol, me.masterRecord);
            }
        }
    },

    clear:function() {
            this.storeTab();
            this.view.symbol = "";
            this.clearFlags();
          //  this.ds.stop();
         //   this.getView().down('grid').store.loadData([])
            this.cleared = true;
    },



    getSnapshot:function () {
        var me = this;
        return this.view.getSnapshot(
            {
                tabs : me.view.tabs ,
            }
        );
    },

    reloadChartData: function() {
        var me = this;
        me.view.setLoading(true);
        me.historicalService.getHistorical(me.view.symbol,'reload/'+me.currentTab.range, me.symbolSource, function(data) {
            me.symbolData = data;

            me.tryAddData(me.view.symbol, data);
        });
    },

    tryAddData: function(symbol,data, isFullRange) {
        var me  =this;
    if (me.chart && me.chart.series[0]){
        me.view.setLoading(false);
        if (me.view.isWindowed) {
            me.view.up('window').setTitle('History Chart ' + CONTROLLER.sanitarize(symbol));
        }
        if (!data || data.length<=0 || data[0].length<6) {
            data =[];
        }


        me.chart.series[0].setData(data.slice());
        me.chart.get('chartTop').update({name:symbol});
        if (isFullRange && data.length > 2) {
            me.chart.xAxis[0].setExtremes(data[0][0], data[data.length -1][0])
        }

        if (me.view.needShowVolume) {
            var volumes = [];
            for (var j = 0; j < data.length; j++)
                volumes.push([data[j][0], data[j][5]]);
            me.chart.get('chartVolume').setData(volumes);
        }
        if (SETTINGS.historyChart && SETTINGS.historyChart.showNewsInChart) {
            me.clearFlags('flagNews')
            me.initNewsService();
            me.processRecordSymbolNews(true);
        }
        me.getChartTrades();

    } else if (!me.isStopped){
        Ext.defer(function(){
            me.tryAddData.call(me, symbol, data, isFullRange)
        }, 100);
    }

},
    getChartData: function(symbol, isFullRange){
     var me = this,chartTop,
         ls = me.lookupReference('lookupSymbol');

       function prepareChartTypeData(data) {
               var rez = [];
               for (var j=0; j<data.length;j++)
               {
                   var ar =[];
                   ar[0] = data[j][0];
                   me.lastChartType =    me.lastChartType || 'area';
                   switch (me.lastChartType.toLowerCase()){
                       case 'line':
                       case 'area':
                       default:
                           ar[1] = data[j][2];
                           break;
                       case 'candlestick':
                       case 'ohlc':
                           ar=ar.concat([data[j][1],data[j][2],data[j][3],data[j][4]])
                           break;
                   }
                   rez.push(ar);
               }
               return rez;


       }

        if (symbol && me.loadingSymbol !== symbol) {
            me.view.setLoading(true);
            me.loadingSymbol = symbol;
            me.historicalService.getHistorical(symbol,me.currentTab.range, me.symbolSource, function(data) {
                me.symbolData = data;
                me.tryAddData(symbol, data, isFullRange);
            });
        } else {
            me.loadingSymbol = symbol;
            me.tryAddData(symbol,[], isFullRange);
        }

    },

    chartTypeHandler:function (item, e, eOpts) {
        var chart = this.chart;
        this.view.chartType = item.config.data.toLowerCase();
        var newChartOpt = {
            type: this.view.chartType
        }, chartTop = this.chart ?  this.chart.get('chartTop') : null;
        if (chartTop) {
          if (getTypeGroup(this.lastChartType) != getTypeGroup(this.view.chartType)) {
                newChartOpt.data = this.symbolData.slice();
           }
            chartTop.update(newChartOpt);
            this.lastChartType = this.view.chartType;
        }


        function getTypeGroup(t) {
            var tl = t ? t.toLowerCase() : '';
            if (tl == 'line' || tl == 'area')
                return 1;
            else
                return 2;
        }
    },
    setChartSize:function (chart, w, h) {
        if (chart) {
            if (chart.yAxis && this.view.needShowVolume) {
                var h3 = (h - 35 - (this.view.showNavigator? 40:0)) / 4;
                chart.yAxis[0].options.height = 3 * h3 - 15;
                chart.yAxis[1].options.height = h3;
                chart.yAxis[1].options.top = 3 * h3 + 3;
            }
            chart.setSize(w, h, true);
            var chartTop = chart.get('chartTop');
            setTimeout(function(){
              chartTop.update({type: me.lastChartType})
            }, 100)


        }
    },

    addChart: function(){

        var me =this;
        me.view.setLoading(false);
        var chartYAxis = [
            {
                id:'yaxi1',
                title:{text:''},
                lineWidth:0,
                lineColor:'#AAAAAA'
            }

        ];
        this.lastChartType = this.view.chartType || 'area';
        var chartSeries = [
            {
                name:me.view.symbol,
                type : this.lastChartType,
                threshold : null,
                tooltip : {
                    valueDecimals : 2
                },
                fillColor : {
                    linearGradient : {
                        x1: 0,
                        y1: 0,
                        x2: 0,
                        y2: 1
                    },
                    stops : [[0, Highcharts.getOptions().colors[0]], [1, 'rgba(0,0,0,0)']]
                },
              //  dataGrouping:{enabled:me.grouping},
                animation:{
                    duration:1000
                },
                id:'chartTop'
            },
               {
                type:'flags',
                data:[],
                id:"flagNews",
                shape: 'circlepin',
                width:16,
                tooltip:{ useHtml:true },
                title:'N',
                events:{
                   click:me.clickChartFlag.bind(me)
                },
                showInLegend: false
            },
           {
             type:'flags',
             data:[],
             id:'flagTrades',
             width:22,
             tooltip:{ useHtml:true},
             title:'',
             y:0,
             onSeries: 'chartTop',
             showInLegend: false
           }
        ];
        if (me.view.needShowVolume && chartSeries) {
            chartSeries.push({
                name:'Volume',
                type:'column',
                id:'chartVolume',
                dataGrouping:{enabled:me.view.grouping},
                animation:{
                    duration:1000
                },
                tooltip: {
                    valueDecimals: 4
                },
                yAxis:1
            });
            chartYAxis.push(
                    {
                        lineColor:'#AAAAAA',
                        title:{text:''},
                        top:100,
                        height:100,
                        offset:0,
                        lineWidth:1,
                        id:"yaxi2"
                    }
            );

        }


        me.chart = new Highcharts.StockChart({
          credits : {
                enabled : false
            },
          chart:{
                renderTo:me.view.chartContainerName,
                marginTop:3,
                animation:true,
                spacingBottom:0,
                events: {}
          },
          legend: {
                enabled: true,
                floating: true,
                align: 'left',
                verticalAlign: 'top',
                y: -5,
                margin:3,
                padding:0,
                labelFormat: '<span style="color:{color}">{name}</span>: <b>{point.y:.2f}</b>',
                borderWidth: 0,
                title:{
                  text: '',
                  showDate: '%b-%e, %Y'
                }
            },

            series:chartSeries,
            yAxis:chartYAxis,
            plotOptions: {
                column: {
                    zIndex: 2
                },
                flags: {
                    zIndex: 3,
                    events: {
                        mouseOver: function(){
                            this.chart.flagTooltip = true;
                        },
                        mouseOut: function(){
                            this.chart.flagTooltip = false;

                        }
                    }

                }
            },
            rangeSelector:{
                enabled:false
            },
            exporting:{
                enabled:false
            },
            navigator:{
                // enabled:me.showNavigator,
                margin:2,
                series :{
                    id:'navigatorSeries'
                }
            },
            tooltip:{
                enabled: true,
                formatter: function(t) {
                        if(this.point) {
                            if (typeof this.point.link){
                                return this.point.text;
                            }

                        } else {
                            return false;
                        }

                }
            }

        });

        me.setChartSize(me.chart, me.sizes[0], me.sizes[1]);

    },

    resizeHandler: function (view, width, height, oldWidth, oldHeight) {
        this.sizes = [width, height - (this.view.showToolbar ? 40 : 0)];
        if (this.chart) {
            this.setChartSize(this.chart, width, height - (this.view.showToolbar ? 40 : 0));
        }
    },
    onShowWin: function() {
        if (this.view.isWindowed) {
            var w = this.view.up('window'), controller = this;
            w.dd.addListener('dragend', controller.onWinDragEnd, controller);
            if (controller.chart && controller.sizes) {
                controller.setChartSize(controller.chart, controller.sizes[0], controller.sizes[1]);
            }
        }
    },

    onWinDragEnd : function () {

        if (this.chart && this.sizes) {
            this.setChartSize(this.chart, this.sizes[0], this.sizes[1]);
        }
    },
    onCloseWin:function () {
        var view = this.getView();
        if (this.psTrades) {
          this.psTrades.remove(this.TRADES);
          this.psTrades = null;
        }
        this.isStopped = true;
        if (this.view.isWindowed) {
            this.view.up('window').un('activate', this.onWindowActivate);
            WINDOWSMNG.un('marketgrid_row_change', this.marketgridRowChange, this);
            WINDOWSMNG.un('portfolio_content_row_change', this.marketgridRowChange, this);
            WINDOWSMNG.un('showNewsInChart_changed', this.showNewsInChartChanged, this);
            WINDOWSMNG.un('showTradesInChart_changed', this.showTradesInChartChanged, this);
            if (view.up('window') && view.up('window').dd) {
                view.up('window').dd.removeListener('dragend', this.onWinDragEnd, this);
            }
        }
     /*   if (this.winManager && this.lineOrderChange) {
            this.winManager.un('lineorder_change', this.lineOrderChange, this);
        }*/
      /*  if (this.winManager && this.newsProcessBinded) {
            this.winManager.un("symbol_news_changed", this.newsProcessBinded);
        }
        this.winManager.un('showDividendInChart_changed', this.showDividendInChartChanged);
        if (this.dataSubscriber) {
            this.dataSubscriber.remove(this.dividendConfig);
        }*/
    },

    onWindowActivate:function(){
        var me = this,
            l = me.lookupReference('lookupSymbol');
        if (l){
            l.focus('', 100);
        }
    },

    setChart:function(symbol, record){
        var me = this;
        me.view.symbol = symbol;
        if ( record) {
            me.currentRecord = record;
            if (record.data) {
                me.symbolSource = record.data.src;
            } else if (record.iex) {
                me.symbolSource = 'iex';
            } else {
                me.symbolSource = '';
            }
        }
        var tab = _.find(me.tabs, {name: me.currentTab.name});
        if (!me.currentBtnTab){
            me.currentBtnTab =  me.findTab(tab.name)
        }
        tab.name = me.checkNewName(CONTROLLER.sanitarize(me.view.symbol));
        tab.symbol = me.view.symbol;
        tab.symbolSource = me.symbolSource;
        me.currentBtnTab.setText(tab.name);

        if (me.chart) {
            me.getChartData(symbol);
            var legendOptions = me.chart.legend.options;
            Highcharts.each(me.chart.legend.allItems, function (item) {
                item.legendItem.attr({
                    text: legendOptions.labelFormatter.call(item)
                });
            });
            me.chart.legend.render();
        }  else {
            me.tryAddChart();
        }
       // me.setDynamic(symbol)
    },

    lookupSymbolHandler:function (combo, record, eOpts) {
        if (record.data){
            this.setChart(record.data.symbol, record);
            combo.reset();
        }
    },

    directInputSymbolHandler:function (e) {
      /*  if (e.getKey() === e.ENTER) {
            this.setChart(e.currentTarget.value);
        }*/
    },

    marketgridRowChange : function(rowObj, id){
        var me = this;
        if (!me.view.up('window') || !me.view.up('window').isVisible()){
            return;
        }
        if (me.currentTab.dynamic)
            me.setChart(rowObj.record.Symbol, rowObj.record);
        else {
            me.masterSymbol = rowObj.record.Symbol;
            me.masterRecord = rowObj.record;
        }
    },

    collapseLookupSymbolHandler: function(combo){
       // combo.reset();
    },
    beforequeryLookupSymbol:function(plan){
        //plan.query = Ext.urlEncode(plan.query);
       // console.log('plan.query '+plan.query);

    },

    clearChart:function(){
        combo.reset();
        if (this.chart) {
            if (this.chart.series[0])
                this.chart.series[0].setData([]);
            if (this.chart.series[1])
                this.chart.series[1].setData([]);
        }

    },

    ///news

    initNewsService:function() {
        if (!this.newsSymbolLoader) {
            this.newsService =  Ext.create('top.service.News', {actualProviders: []});
            this.newsSymbolLoader = this.newsService.initLoaderSymbolNews();
        }
    },

    closeNewsService:function() {
        if (this.newsSymbolLoader) {
            this.newsSymbolLoader.stop();
            this.newsService.stop();
            this.clearFlags('flagNews');
        }
    },

    showNewsInChartChanged: function(newValue) {
        var me = this;
        if (newValue) {
            me.initNewsService();
            me.processRecordSymbolNews(true);
        } else {
            me.closeNewsService();
        }
    },

   showTradesInChartChanged: function(newValue) {
      var me = this;
      if (newValue) {
        me.getChartTrades(function(){
          me.chart.redraw();
        });


      } else {
        if (me.psTrades) {
          me.psTrades.remove(this.TRADES);
          me.psTrades = null;
        }
        me.clearFlags('flagTrades');
      }
   },

    processRecordSymbolNews : function(reset) {
        var me = this;
        if (me.currentTab && me.currentTab.symbol) {
            if (reset || me.lastSymbol != me.currentTab.symbol){
                me.lastSymbol = me.currentTab.symbol;
                me.newsSymbolLoader.loadSymbolNews(me.lastSymbol, function(data, symbol) {
                    if (data.length > 0 && me.lastSymbol == symbol) {
                        me.newsProcess(symbol,data);
                    }
                });
            }
        }
    },

    clearFlags: function(flagName){
        var me = this,
            needClear = flagName ? [flagName] : ['flagNews', 'flagTrades']
        if (me.chart ) {
          needClear.forEach(function(flag){
            if (me.chart.get(flag)) {
              me.chart.get(flag).setData([]);
            }
          })
        }
    },

    showFlags: function(flagName, points, canDrawDirect){
        var me = this;
        var flag = me.chart.get(flagName);
        if (flag) {
          me.clearFlags(flagName);
          for (var j = 0; j < points.length; j++) {
            flag.addPoint(points[j]);
          }
          if (!canDrawDirect) {
            flag.update();
          }
        }
    },
    newsProcess:function (symbol,data, append){
        var me = this;

        if (!SETTINGS.historyChart.showNewsInChart || !me.chart){
            me.flagSymbol = '';
            me.clearFlags('flagNews');
            return;
        }
        if ( symbol === me.currentTab.symbol) {
            var flagNews = me.chart.get('flagNews');
            oldFlagSymbol = me.flagSymbol;
            if(flagNews) {
                if (oldFlagSymbol != symbol){
                    me.flagSymbol = symbol;
                    me.clearFlags('flagNews');
                }else	{}
                if (flagNews.data.length === data.length){
                    return;
                }
            }
            var step = data.length> 50 ? Math.ceil(data.length/50) : 1
            canDrawDirect = data.length/step<10;
            for (var j = 0; j < data.length; j+=step) {
                data[j].date = new Date(data[j].date);
                flagNews.addPoint({x:data[j].date.getTime(),
                    link:data[j].link,
                    text:data[j].title
                },canDrawDirect);
            }
            if (!canDrawDirect){
                flagNews.update();
            }
        }

    },
    clickChartFlag:function (event) {

        this.flagClick(event.point.link);
    },
    flagClick:function (link) {
        window.open(link, '_blank');
    },

});
