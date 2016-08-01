/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.intradaychart.IntradayChartController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.intradaychart',
    mixins: {
        tabhelper : 'top.mixins.TabHelper'
    },
    tabsName:'intradaytabs',
    renameTabToSymbol: true,

    init: function() {
        var me = this;
        me.intradayService = Ext.create('top.service.Intraday');
        me.mixins.tabhelper.init(me);
        //me.view.symbol = 'EURUSD=X';
        //me.tryAddChart();
        //me.intradayService.getIntraday("GOOG", function(data) {
         //   console.log("%j", data);
          //  tryAddData(data)
        //});
        Ext.defer(function(){
            me.lookupReference('lookupSymbol').focus();
            me.view.up('window').on('activate', me.onWindowActivate, me);
        }, 1000);
        if (me.view.isWindowed) {
            WINDOWSMNG.on('marketgrid_row_change', this.marketgridRowChange, this);
        }
    },

    getSnapshot:function () {
        var me = this;
        return this.view.getSnapshot(
            {
                tabs : me.view.tabs ,
            }
        );
    },

    getChartData: function(symbol){
        var me = this,chartTop,
            ls = me.lookupReference('lookupSymbol');
        function tryAddData(data) {
            if (me.chart && me.chart.series[0]){
                me.view.setLoading(false);
                if (me.view.isWindowed) {
                    me.view.up('window').setTitle('Intraday Chart ' + symbol);
                }

                //--
                if (me.view.showNavigator) {
                    var extremes = me.chart.xAxis[0].getExtremes();//view part top chart
                    var chartNavigator = me.chart.get('navigatorSeries');
                    if (extremes && chartNavigator &&  data && data.length > 1) {
                        var mi=null, ma=null;
                        if (extremes.min > data[0][0]) {
                            mi = data[0][0];
                        }
                        if (extremes.max < data[data.length-1][0]) {
                            ma = data[data.length-1][0];
                        }

                        if( mi || ma) {
                            console.log("mi="+ mi +" ma="+ma+" | " + (mi || extremes.min)+" - "+( ma ||extremes.max));
                            me.chart.xAxis[0].setExtremes(mi || extremes.min, ma ||extremes.max)
                            me.chart.xAxis[1].setExtremes(mi || extremes.min, ma ||extremes.max)
                        }
                    }
                }
                if (!data || data.length<=0 || data[0].length<6) {
                    data =[];
                }

                me.chart.series[0].setData(data);
                me.chart.get('chartTop').update({name:symbol});
                //if (!ls.getValue()) {
                //    ls.setValue(symbol);
                // }
//--


                if (me.view.needShowVolume) {
                    var volumes = [];
                    for (var j = 0; j < data.length; j++)
                        volumes.push([data[j][0], data[j][5]]);
                    me.chart.series[1].setData(volumes);
                }


                if (!me.updateTimer) {
                    me.startUpdates(symbol);
                }

            } else if (!me.isStopped){
                me.tryAddDataTimer = Ext.defer(tryAddData, 100);
            }

        }
        if (symbol) {
            me.intradayService.getIntraday(symbol, function(data) {
                tryAddData(data)
            });
        } else {
            tryAddData([]);
        }
    },

    addChartPoint:function (pointData) {
        var ar = [];
        ar[0] = pointData[0];
        switch ( this.view.chartType.toLowerCase()) {
            case 'line':
            case 'area':
            default:
                ar[1] = pointData[1];
                break;
            case 'candlestick':
            case 'ohlc':
                ar = ar.concat([pointData[2], pointData[3], pointData[4], pointData[5]])
                break;
        }
        return ar;
    },


    startUpdates: function(){
        var me = this;
        console.log('startUpdates '+top.tools.Util.timeNow());
        me.updateTimer=Ext.defer(function() {
            if (me.view) {
                me.intradayService.getIntradayUpdates(me.view.symbol, function (changes) {
                    if (changes && changes.add && !me.isStopped) {
                        console.log("Intraday replace %s, %j", me.view.symbol, changes);
                        if (me.chart) {//&& data.length > 0  && me.lastTickTime === data[0][0]) {
                            var topData = me.chart.get('chartTop').data,
                                needRedraw = false;
                            if (topData.length > 0) {
                                var updateIndex = changes.remove || 0;
                                Ext.each(changes.add, function (p) {
                                    var d = me.addChartPoint(p);
                                    if (!!updateIndex && updateIndex < topData.length) {
                                        topData[updateIndex].update(d, true);
                                        if (me.needShowVolume) {
                                            var volData = me.chart.get('chartVolume').data;
                                            if (volData.length > 0) {
                                                volData[updateIndex].update(p[5], true);
                                            }
                                        }

                                        updateIndex++;
                                        if (updateIndex >= topData.length) {
                                            updateIndex = 0;
                                        }
                                    } else {
                                        needRedraw = true;
                                        me.chart.get('chartTop').addPoint(d, false);
                                        if (me.needShowVolume)
                                            me.chart.get('chartVolume').addPoint([p[0], p[5]], false);

                                    }
                                });
                                if (needRedraw) {
                                    me.chart.redraw();
                                }

                            }
                        }

                    }
                    if (!me.isStopped) {
                        console.log('Re startUpdates '+top.tools.Util.timeNow());
                        me.startUpdates();
                    }

                })
            }
        }, 10000);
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
        //var clickHandlerBinded = me.clickHandler.bind(me);
        var chartSeries = [
            {
                name:me.view.symbol,
              //  data:me.getChartData(),
                animation:{
                    duration:1000
                },
                dataGrouping :{enabled:false},
                id:'chartTop'
            }
        ];



        if (me.view.needShowVolume && chartSeries) {
           // var volumes = [];
           // for (var j = 0; j < data.length; j++)
           //     volumes.push([data[j][0], data[j][5]]);

            chartSeries.push({
                name:'Volume',
               // data:volumes,
                type:'column',
                id:'chartVolume',
                dataGrouping:{enabled:false},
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
                events: {

                }
            },


            legend: {
                enabled: true,
                floating: true,
                align: 'left',
                verticalAlign: 'top',
                y: 0,
                labelFormat: '<span style="color:{color}">{name}</span>: <b>{point.y:.4f}</b>',

                borderWidth: 0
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
            }
        });

        me.setChartSize(me.chart, me.sizes[0], me.sizes[1]);

    },


    tryAddChart: function(){
        var me = this;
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


    toggleIChartTab: function(container, button, pressed) {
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
        me.view.symbol = me.currentTab.symbol;
        me.lookupReference('btnDynamic').setPressed(!!me.currentTab.dynamic);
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

    setDynamic:function(value, symbol){
        this.currentTab.dynamic = value;
        if (symbol){
            var w = this.view.up('window');
            if (w){
                w.setTitle('Intraday Chart '+symbol);
            }
            this.setChart(symbol);
        } else {
            if (me.masterSymbol){
                me.setChart(me.masterSymbol);
            }
        }
    },

    storeTab: function(){
        var me = this;
        if (me.currentTab) {
            me.currentTab.symbol =  me.view.symbol;
            if (me.lookupReference('btnDynamic')) {
                me.currentTab.dynamic =  me.lookupReference('btnDynamic').pressed;
            }
        }
    },

    clear:function() {
        this.storeTab();
        this.view.symbol = "";
        //  this.ds.stop();
        //   this.getView().down('grid').store.loadData([])
        this.cleared = true;


    },

    setChartSize:function (chart, w, h) {
        if (chart) {
            if (chart.yAxis && this.view.needShowVolume) {
                var h3 = (h - 35 - (this.view.showNavigator? 40:0)) / 4;
                chart.yAxis[0].options.height = 3 * h3 - 15;
                chart.yAxis[1].options.height = h3;
                chart.yAxis[1].options.top = 3 * h3 + 3;
            }
            chart.setSize(w, h, false);
            chart.redraw();
        }
    },



    resizeHandler: function (view, width, height, oldWidth, oldHeight) {
        this.sizes = [width, height - (this.view.showToolbar ? 40 : 0)];
        if (this.chart) {
            this.setChartSize(this.chart, width, height - (this.view.showToolbar ? 40 : 0));
        }
    },

    setChart:function(symbol){
        var me = this;
        me.view.symbol = symbol;
        var tab = _.find(me.tabs, {name: me.currentTab.name});
        if (!me.currentBtnTab){
            me.currentBtnTab =  me.findTab(tab.name)
        }
        tab.name = me.checkNewName(me.view.symbol);
        tab.symbol = me.view.symbol;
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
        //me.setDynamic(undefined, symbol)
    },

    lookupSymbolHandler:function (combo, record, eOpts) {
        if (record.data){
            this.setChart(record.data.symbol);
            combo.reset();

        }
    },

    beforequeryLookupSymbol:function(plan){
        plan.query = 'select * from html where url ="https://s.yimg.com/aq/autoc?query='+plan.query+'&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"';
        console.log('plan.query '+plan.query);

    },

    collapseLookupSymbolHandler: function(combo){
        // combo.reset();
    },

    marketgridRowChange : function(rowObj, id){
        var me = this;
        if (!me.view.up('window') || !me.view.up('window').isVisible()){
            return;
        }
        if (me.currentTab.dynamic)
            me.setChart(rowObj.record.Symbol);
        else
            me.masterSymbol = rowObj.record.Symbol;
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

    onCloseFunc:function () {
        //var view = this.getView();
        if (this.view.isWindowed) {
            WINDOWSMNG.un('marketgrid_row_change', this.marketgridRowChange, this);
        }
        this.view.up('window').un('activate', this.onWindowActivate);
        this.isStopped = true;
        if(this.updateTimer) {
            clearTimeout(this.tryAddDataTimer);
        }
        if(this.updateTimer){
            clearTimeout(this.updateTimer);
        }
     },
    onWindowActivate:function(){
        var me = this,
            l = me.lookupReference('lookupSymbol');
        if (l){
            l.focus('', 100);
        }
    },
    chartTypeHandler:function (item, e, eOpts) {
        var chart = this.chart;
        this.view.chartType = item.config.data.toLowerCase();
        var newChartOpt = {
            type: this.view.chartType
        }, chartTop = this.chart.get('chartTop');
        if (chartTop) {
            //if (getTypeGroup(this.lastChartType) != getTypeGroup(this.chartType)) {
            //    newChartOpt.data = this.getChartData();
            //}
            chartTop.update(newChartOpt);
            this.lastChartType = this.view.chartType;
        }


        function getTypeGroup(t) {
            var tl = t.toLowerCase();
            if (tl == 'line' || tl == 'area')
                return 1;
            else
                return 2;
        }
    },




});