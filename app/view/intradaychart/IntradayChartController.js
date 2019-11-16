/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.intradaychart.IntradayChartController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.intradaychart',
    mixins: {
        tabhelper: 'top.mixins.TabHelper'
    },
    tabsName: 'intradaytabs',
    renameTabToSymbol: true,
    requires: [
        'top.service.Intraday'
    ],

    init: function () {
        var me = this;
        me.intradayService = Ext.create('top.service.Intraday');
        me.mixins.tabhelper.init(me);
        me.actualAllOrders = [];
        me.lineHover = false;
        me.lineHoverDragged = false;
        me.delayRequest = 60000;
        Ext.defer(function () {
            //var store = me.lookupReference('lookupSymbol').getStore();
            //store.getProxy().setUrl(SETTINGS.loginUrl+'/top/lookup/');
            me.lookupReference('lookupSymbol').focus();
            if (me.view.isWindowed) {
                me.view.up('window').on('activate', me.onWindowActivate, me);
            }
        }, 1000);
        if (me.view.isWindowed) {
          WINDOWSMNG.on('marketgrid_row_change', this.marketgridRowChange, this);
          WINDOWSMNG.on('portfolio_content_row_change', this.marketgridRowChange, this);
          WINDOWSMNG.on('lineorder_change', this.lineOrderChange, this);
          WINDOWSMNG.on('lineorder_new-remove', this.lineOrderNewRemove, this);
          WINDOWSMNG.on('showTradesInChart_changed', this.showTradesInChartChanged, this);

        }
      me.TRADES = me.view.chartContainerName
    },
  getChartTrades: function() {
    var me = this,
       params = {  underlying: me.view.symbol };
    if(!me.psTrades) {
      if(CONTROLLER.getPSService()) {
        me.psTrades = CONTROLLER.getPSObserver();
        me.psTrades.add(me.TRADES, params, me.onPSTrades.bind(me), 10000);
      } else {
        console.log('wait  PSService');
        Ext.defer(function(){
          me.getChartTrades(callback)
        }, 1000)
      }
    } else {
      me.psTrades.update(me.TRADES, params);
    }
  },
  onPSTrades: function(trades) {
    var me = this,
       extremes = me.chart.xAxis[0].getExtremes();
    var points = trades
      // .filter(function (trade) {
      //   return top.tools.Util.toDate(trade.trade_time) >= extremes.min;
      // })
       .map(function (trade, i) {
         var dateTime = top.tools.Util.toDate(trade.trade_time);
          var dateTimeT = new Date(dateTime.getTime() - 2 * dateTime.getTimezoneOffset() * 60000)//2shift highchart will show (timeoffset=0)
         return {
           x: dateTimeT.getTime(),
           text: Ext.String.format('Time:{0}<br/>' +
              'Price:{1}<br/>' +
              'Volume:{2}',
              Ext.Date.format(new Date(dateTime.getTime() -  dateTime.getTimezoneOffset() * 60000),'H:i:s, d M'), //trade.trade_time.split('.').shift()
              Ext.util.Format.number(trade.price, '0.####'),
              Ext.util.Format.number(trade.volume, '0.####')),
           title: ' ',
           shape: trade.side === 'S' ? 'url(resources/images/up_green.png)' : 'url(resources/images/down_red.png)'
         }

       });

    me.showFlags('flagTrades', points, false);
  },
  showFlags: function(flagName, points, canDrawDirect){
    var me = this;
    var flag = me.chart.get(flagName);
    if (flag) {
      me.clearFlags(flagName);
      if (points.length) {
     /* var extremes = me.chart.xAxis[0].getExtremes();//view part top chart
      var newExtr = extremes.max;*/
      for (var j = 0; j < points.length; j++) {
        flag.addPoint(points[j], !canDrawDirect);
       // if (newExtr < points[j].x) {
       //   newExtr = points[j].x
      }
      }
      //console.log('extr>>>',newExtr,extremes.max);
      if (!canDrawDirect) {
//        flag.update();
        me.chart.redraw();
       /* if (newExtr !== extremes.max) {
          me.chart.xAxis[0].setExtremes(extremes.min, newExtr)
          me.chart.xAxis[1].setExtremes(extremes.min, newExtr)
        }*/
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
  getSnapshot: function () {
        var me = this;
        return this.view.getSnapshot(
            {
                tabs: me.view.tabs,
            }
        );
    },

    getChartData: function (symbol, data) {
        var me = this, chartTop,
            ls = me.lookupReference('lookupSymbol');
        if ( me.view.record) {
            me.currentRecord = me.view.record;
            if (me.currentRecord.data) {
                me.symbolSource = record.data.src;
            } else if (me.currentRecord.iex) {
                me.symbolSource = 'iex';
            }
        }
        function tryAddData(data) {
            if (me.view && me.chart && me.chart.series[0]) {
                me.view.setLoading(false);
                if (me.view.isWindowed) {
                    me.view.up('window').setTitle('Intraday Chart ' + symbol);
                }
                if(data.add) {
                    me.addChartChanges(data);
                    return;
                }
                //--
                if (me.view.showNavigator) {
                    var extremes = me.chart.xAxis[0].getExtremes();//view part top chart
                    var chartNavigator = me.chart.get('navigatorSeries');
                    if (extremes && chartNavigator && data && data.length > 1) {
                        var mi = null, ma = null;
                        if (!extremes.min || extremes.min > data[0][0]) {
                            mi = data[0][0];
                        }
                        if (!extremes.max || extremes.max < data[data.length - 1][0]) {
                            ma = data[data.length - 1][0];
                        }

                        if (mi || ma) {
                            me.chart.xAxis[0].setExtremes(mi || extremes.min, ma || extremes.max)
                            me.chart.xAxis[1].setExtremes(mi || extremes.min, ma || extremes.max)
                        }
                    }
                }
                if (!data || data.length <= 0 || data[0].length < 6) {
                    data = [];
                }

                me.chart.series[0].setData([].concat(data));
                me.chart.get('chartTop').update({name: symbol});
                me.chart.xAxis[0].removePlotLine('dateSeparator');
                if (me.intradayService.chartsDateSeparator[symbol]) {
                  me.chart.xAxis[0].addPlotLine({
                    color: '#0c9694',
                    width: 1,
                    dashStyle: 'longdashdot',
                    id: 'dateSeparator',
                    value: me.intradayService.chartsDateSeparator[symbol],
                  });

                }

                if (me.view.needShowVolume) {
                    var volumes = [];
                    for (var j = 0; j < data.length; j++)
                        volumes.push([data[j][0], data[j][5]]);
                    me.chart.get('chartVolume').setData(volumes);
                }


                if (!me.updateTimer) {
                    me.startUpdates(symbol);
                }

                getOrders();
                me.getChartTrades();

            } else if (!me.isStopped) {
                me.tryAddDataTimer = Ext.defer(tryAddData, 100);
            }

        }


        function isActualOrder(o) {
            return true;//(o.TransactionState=="1" || o.TransactionState=="5" || o.TransactionState=="6" || o.TransactionState=="15") && //active and pending//5, 15,17
            //Radarlite.view.intradaychart.Util.dateFromISO8601(o.ModifyTime).getTime()>me.currentDate.getTime();
        }

        function getOrders() {
            if (!me.ordersData) {
                me.ordersData = CONTROLLER.fix.orders;
                me.order_changeSet = true

            }
            me.actualAllOrders = [];
            me.ordersData.on('order', me.onOrderTradeData, me);
            me.ordersData.getOrderTrades(true, false).then(
                function (orders) {
                    // if (me.actualAllOrders.length <=0 ) {
                    //     me.actualAllOrders = orders;
                    //  } else {
                    orders.forEach(function (o) {
                        me.tryAddOrder(o);
                    })
                    // }

                    me.showOrdersIfCan();
                }
            );
            /*  me.ordersRequested = true;
             me.winManager.ordersTrades.getData.call(me.winManager.ordersTrades, me.filter,  me.currentDate, function (data, isOrdersData, isRequest) {
             me.enableTradeFrom.call(me, true);
             if (isOrdersData == 'order'){
             me.actualAllOrders =_.filter(data, isActualOrder)
             if(me.actualAllOrders.length > 0){
             showOrdersIfCan();
             }

             }
             });*/
            me.enableTradeFrom(true);
        }
        if (data) {
            tryAddData(data)

        } else {
            if (symbol) {
                me.view.setLoading(true);
                me.intradayService.getIntraday(symbol,  me.symbolSource, function (data) {
                    if (symbol ===   me.intradayService.currentSymbol || !data.add ){
                        tryAddData(data)
                    }

                });
            } else {
                tryAddData([]);
            }

        }
    },

    showOrdersIfCan: function () {
        var me = this;
        if (me.chart && me.chart.yAxis) {
            me.showOrders();
        } else {
            clearTimeout(me.showOrdersTimer);
            me.showOrdersTimer = setTimeout(function () {
                me.showOrdersIfCan();
            }, 300)
        }
    },

    tryAddOrder: function (msg, added) {
        var me = this;
        if (me.currentTab.symbol === msg.Symbol &&
            (msg[39] == 0 || msg[39] == 1 || msg[39] == 2 || msg[39] == 4)) { //only New || Partially filled ||  2 = Filled
            var ind = me.actualAllOrders.findIndex(function (o) {
                return msg['11'] === o['11'];
            });
            if (ind < 0 && msg[39] < 2) {
                me.actualAllOrders.push(msg);
            } else if (msg[39] >= 2) {
                me.actualAllOrders.splice(ind, 1);
            }
        }
    },

    onOrderTradeData: function (data) {
        var me = this;
        me.view.setLoading(false);
        if (data.clear) {
            me.actualAllOrders = [];
        } else if (data.hasOwnProperty('added')) {
            me.tryAddOrder(data.msg, data.added);
        }
        me.showOrdersIfCan();
    },
    addChartPoint: function (pointData) {
        var ar = [];
        ar[0] = pointData[0];
        switch (this.view.chartType.toLowerCase()) {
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


    addChartChanges: function(changes){
        const me =this;
        if (me.chart) {//&& data.length > 0  && me.lastTickTime === data[0][0]) {
            var topData = me.chart.get('chartTop').data,
                needRedraw = false;
            if (topData.length > 0) {
                var updateIndex = changes.remove || 0;
                Ext.each(changes.add, function (p) {
                    var d = me.addChartPoint(p);
                    if (!!updateIndex && updateIndex < topData.length) {
                        topData[updateIndex].update(d, true);
                        if (me.view.needShowVolume) {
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
                        if (me.view.needShowVolume)
                            me.chart.get('chartVolume').addPoint([p[0], p[5]], false);

                    }
                });
                if (needRedraw) {
                    me.chart.redraw();
                }

            } else {
                me.getChartData(me.view.symbol, changes.add);
            }
        }
    },
    startUpdates: function () {
        var me = this;
        if(CONTROLLER.isIEXPremium()){
           return;
        }
       me.updateTimer = Ext.defer(function () {
            if (me.view) {
                me.intradayService.getIntradayUpdates(me.view.symbol, me.symbolSource, function (changes) {
                    if (changes && changes.add && !me.isStopped) {
                        if (me.chart) {//&& data.length > 0  && me.lastTickTime === data[0][0]) {
                            var topData = me.chart.get('chartTop').data,
                                needRedraw = false;
                            if (topData.length > 0) {
                                var updateIndex = changes.remove || 0;
                                Ext.each(changes.add, function (p) {
                                    var d = me.addChartPoint(p);
                                    if (!!updateIndex && updateIndex < topData.length) {
                                        topData[updateIndex].update(d, true);
                                        if (me.view.needShowVolume) {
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
                                        if (me.view.needShowVolume)
                                            me.chart.get('chartVolume').addPoint([p[0], p[5]], false);

                                    }
                                });
                                if (needRedraw) {
                                    me.chart.redraw();
                                }

                            } else {
                                me.getChartData(me.view.symbol, changes.add);
                            }
                        }

                    }
                    if (!me.isStopped) {
                        me.startUpdates();
                    }

                })
            }
        }, me.delayRequest);
    },

    addChart: function () {

        var me = this;
        me.view.setLoading(false);

        var chartYAxis = [
            {
                id: 'yaxi1',
                title: {text: ''},
                lineWidth: 0,
                lineColor: '#AAAAAA'
            }

        ];
        //var clickHandlerBinded = me.clickHandler.bind(me);
        var chartSeries = [
            {
                name: me.view.symbol,
                threshold: null,
                tooltip : {
                  valueDecimals : 2
                },
              dataGrouping: {enabled: false},
              animation: {
                    duration: 1000
                },
                id: 'chartTop'
          },
          {
            type:'flags',
            data:[],
            id:'flagTrades',
            width:22,
            tooltip:{ useHtml:true},
            title:'',
            text:'aaa',
            y:0,
            onSeries: 'chartTop',
            showInLegend: false
          }
        ];


        if (me.view.needShowVolume && chartSeries) {

            chartSeries.push({
                name: 'Volume',
                 type: 'column',
                id: 'chartVolume',
                dataGrouping: {enabled: false},
                animation: {
                    duration: 1000
                },
                tooltip: {
                    valueDecimals: 4
                },
                yAxis: 1

            });
            chartYAxis.push(
                {
                    lineColor: '#AAAAAA',
                    title: {text: ''},
                    top: 100,
                    height: 100,
                    offset: 0,
                    lineWidth: 1,
                    id: "yaxi2",
                    min:0,

                }
            );

        }

        var d = new Date();
        me.chart = new Highcharts.StockChart({
          credits: {
                enabled: false
          },
          chart: {
                renderTo: me.view.chartContainerName,
                marginTop: 3,
                animation: true,
                spacingBottom: 0,
                events: {
                    redraw: function () {
                        _.each(me.lineOrders, function (pl) {
                            //if(me.canRedraw)
                            pl.redrawTT();
                        });

                    }
                },
          },

          legend: {
                enabled: true,
                floating: true,
                align: 'left',
                verticalAlign: 'top',
                y: -5,
                labelFormat: '<span style="color:{color}">{name}</span>: <b>{point.y:.4f}</b>',
                title:{
                  text: '',
                  showDate:'%b-%e, %Y %H:%M'
                },
                borderWidth: 0
            },
          tooltip: {
                enabled: true,
                hideDelay: 100,
                formatter: function (t) {
                    if (me.overLineOrder) {
                        return false;
                    } else {
                        return me.isShowTooltip ? t.defaultFormatter.call(this, t) : false;
                    }
                }
            },


          series: chartSeries,
            yAxis: chartYAxis,
            plotOptions: {

                series: {
                  threshold: null
                },
                area: {
                  threshold: null
                },

              column: {
                    zIndex: 2
                },
                flags: {
                    zIndex: 3,
                    events: {
                        mouseOver: function () {
                            this.chart.flagTooltip = true;
                        },
                        mouseOut: function () {
                            this.chart.flagTooltip = false;

                        }
                    }

                }
            },

            rangeSelector: {
                enabled: false
            },
            exporting: {
                enabled: false
            },
            navigator: {
                // enabled:me.showNavigator,
                margin: 2,
                series: {
                    id: 'navigatorSeries'
                }
            },

          tooltip:{
            enabled: true,
            formatter: function(t) {
              if(this.point) {
                  return this.point.text;
              }
              return false;
            }
          }
        });

        me.setChartSize(me.chart, me.sizes[0], me.sizes[1]);
        if (!me.chartContainerMoused) {
            top.view.intradaychart.Util.addHighchartEventHandlers.call(me);
            me.chartContainerMoused = true;
        }


    },


    tryAddChart: function () {
        var me = this;

        function addChart() {
            if (Ext.get(me.view.chartContainerName)) {
                if (me.view.symbol) {
                    if (!me.chart) {
                        me.addChart();
                    }
                    me.getChartData(me.view.symbol);
                } else {
                    me.view.setLoading(false);
                }
            } else if (!me.isStopped) {
                Ext.defer(addChart, 500);
            }
        }

        addChart();
    },


    toggleIChartTab: function (container, button, pressed) {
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
        me.clear();
        me.currentTab = me.tabs[tab];
        if (me.currentTab.symbol) {
            CONTROLLER.fix.getSecurity(me.currentTab.symbol).then(function (secs) {
                me.currentTab.exchanges = secs;
            })
        }
        me.view.symbol = me.currentTab.symbol;
        me.symbolSource = me.currentTab.symbolSource;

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

    setDynamic: function (value, symbol) {
        this.currentTab.dynamic = value;
        if (symbol) {
            var w = this.view.up('window');
            if (w) {
                w.setTitle('Intraday Chart ' + symbol);
            }
            this.setChart(symbol);
        } else {
            if (me.masterSymbol) {
                me.setChart(me.masterSymbol, me.masterRecord);
            }
        }
    },

    storeTab: function () {
        var me = this;
        if (me.currentTab) {
            me.currentTab.symbol = me.view.symbol;
            me.currentTab.symbolSource =  me.symbolSource;
            if (me.lookupReference('btnDynamic')) {
                me.currentTab.dynamic = me.lookupReference('btnDynamic').pressed;
            }
        }
    },

    clear: function () {
        this.storeTab();
        this.view.symbol = "";
        //  this.ds.stop();
        //   this.getView().down('grid').store.loadData([])
        this.cleared = true;

    },

    showOrders: function () {
        var me = this;
        if (me.isStopped) return;
        if (me.chart && me.chart.yAxis) {

            if (me.showOrdersTimer != 0) {
                clearTimeout(me.showOrdersTimer);
                me.showOrdersTimer = 0;
            }
            var plotLinesAndBands = me.chart.yAxis[0].plotLinesAndBands,
                i = plotLinesAndBands.length;
            while (i--) {
                if (plotLinesAndBands[i].id && plotLinesAndBands[i].id.indexOf('lineID') >= 0) {
                    plotLinesAndBands[i].destroy();
                }
            }
            if (me.lineOrders) {
                var i = me.lineOrders.length;
                while (i--) {
                    me.lineOrders[i].clear();
                    delete me.lineOrders[i];
                }
            }
            me.lineOrders = me.newLineOrder ? [me.newLineOrder] : [];
            //  if (me.chartData && me.chartData.length > 0) {
            me.symbolOrders = _.filter(me.actualAllOrders, function (o) {
                return o.Symbol == me.currentTab.symbol;// && (o.TransactionState=="2" || o.TransactionState=="11" || o.TransactionState=="1")
            });
            var oMin = _.min(me.symbolOrders, function (o) {
                return o.Price;
            })
            var oMax = _.max(me.symbolOrders, function (o) {
                return o.Price;
            })
            var needScale = true;
            _.each(me.symbolOrders, function (o) {
                me.lineOrders.push(new top.view.intradaychart.lineOrder(me, o, needScale, oMin.Price, oMax.Price));
                needScale = false;
            })
            if (me.lineOrders.length <= 0) {
                me.chart.yAxis[0].setExtremes(null, null);
            }
            // }
        }
    },

    setChartSize: function (chart, w, h) {
      var me = this;
        if (chart) {
            if (chart.yAxis && this.view.needShowVolume) {
                var h3 = (h - 35 - (this.view.showNavigator ? 40 : 0)) / 4;
                chart.yAxis[0].options.height = 3 * h3 - 15;
                chart.yAxis[1].options.height = h3;
                chart.yAxis[1].options.top = 3 * h3 + 3;
            }
            chart.setSize(w, h, true);
            var chartTop =  me.chart.get('chartTop');
            setTimeout(function(){
              chartTop.update({type: me.view.chartType})
            }, 100)


        }
    },


    resizeHandler: function (view, width, height, oldWidth, oldHeight) {
       var me = this;
        this.sizes = [width, height - (this.view.showToolbar ? 40 : 0)];
        if (this.chart) {
            this.setChartSize(this.chart, width, height - (this.view.showToolbar ? 40 : 0));
        }

    },

    setChart: function (symbol,record) {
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
        if (!me.currentBtnTab) {
            me.currentBtnTab = me.findTab(tab.name)
        }
        tab.name = me.checkNewName(me.view.symbol);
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
        } else {
            me.tryAddChart();
        }
        //me.setDynamic(undefined, symbol)
    },

    lookupSymbolHandler: function (combo, record, eOpts) {
        if (record.data) {
            this.setChart(record.data.symbol, record);
            combo.reset();

        }
    },

    directInputSymbolHandler: function (e) {
        //if (e.getKey() === e.ENTER) {
         //   this.setChart(e.currentTarget.value);
        //}
    },

    beforequeryLookupSymbol: function (plan) {
        // plan.query = 'select * from html where url ="https://s.yimg.com/aq/autoc?query='+plan.query+'&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"';
        //console.log('plan.query '+plan.query);

    },


    lineOrderChange: function (order, newValue, newVolume, owner) {
        var me = this;
        if (me == owner || !me.up('window') || !me.up('window').isVisible()) {
            return;
        }
        var targetLine = _.find(me.lineOrders, function (l) {
            return l.getOrder().PKID == order.PKID;
        })
        if (targetLine) {
            targetLine.redrawValue(newValue, newVolume);
        }
    },

    lineOrderNewRemove: function (order) {
        var me = this,
            ind = me.lineOrders.indexOf(me.newLineOrder);
        if (ind >= 0) {
            me.lineOrders.splice(ind, 1);
        }
        me.newLineOrder = null;
        me.enableTradeFrom(true);
    },

    enableTradeFrom: function (enbl) {
        var btn = this.lookupReference('btnTrade');
        if (!btn) return;
        btn.setDisabled(!enbl)

    },


    marketgridRowChange: function (rowObj, id) {
        var me = this;
        if (!me.view.up('window') || !me.view.up('window').isVisible()) {
            return;
        }
        if (me.currentTab.dynamic)
            me.setChart(rowObj.record.Symbol, rowObj.record);
        else {
            me.masterSymbol = rowObj.record.Symbol;
            me.masterRecord = rowObj.record;

        }
    },

    onShowWin: function () {
        if (this.view.isWindowed) {
            var w = this.view.up('window'), controller = this;
            w.dd.addListener('dragend', controller.onWinDragEnd, controller);
            if (controller.chart && controller.sizes) {
                controller.setChartSize(controller.chart, controller.sizes[0], controller.sizes[1]);
            }
        }
    },

    onWinDragEnd: function () {
        if (this.chart && this.sizes) {
            this.setChartSize(this.chart, this.sizes[0], this.sizes[1]);
        }
    },

    onCloseWin: function () {
        //var view = this.getView();
        if (this.view.isWindowed) {
            WINDOWSMNG.un('marketgrid_row_change', this.marketgridRowChange, this);
            WINDOWSMNG.un('portfolio_content_row_change', this.marketgridRowChange, this);
            WINDOWSMNG.un('showTradesInChart_changed', this.showTradesInChartChanged, this);
            this.view.up('window').un('activate', this.onWindowActivate);
        }
        this.isStopped = true;
        if (this.updateTimer) {
            clearTimeout(this.tryAddDataTimer);
        }
        if (this.updateTimer) {
            clearTimeout(this.updateTimer);
        }
    },
    onWindowActivate: function () {
        var me = this,
            l = me.lookupReference('lookupSymbol');
        if (l) {
            l.focus('', 100);
        }
    },
    chartTypeHandler: function (item, e, eOpts) {
        var chart = this.chart;
        this.view.chartType = item.config.data.toLowerCase();
        var newChartOpt = {
            type: this.view.chartType,
            threshold: null,
        }, chartTop = this.chart ? this.chart.get('chartTop') : '';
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


    tradeFromChartmHandler: function (item) {
        var me = this,
            yExtr = this.chart.yAxis[0].getExtremes(),
            o = {
                Symbol: me.currentTab.symbol,
                Volume: 100,
                Price: Math.round((yExtr.min + yExtr.max) / 2),//item.config.data == "buy" ? me.record.Bid : me.record.Offer,
                Side: item.config.data == "buy" ? "1" : "2",
                tradeFromChart: true
            }
        me.newLineOrder = new top.view.intradaychart.lineOrder(me, o, false);
        if (!me.lineOrders) {
            me.lineOrders = [];
        }
        me.lineOrders.push(me.newLineOrder);
        me.enableTradeFrom(false);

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


});
/*
 "0"
 8
 :
 "FIX.4.4"
 9
 :
 "277"
 10
 :
 "022"
 11
 :
 "58_11_14"
 14
 :
 "0"
 15
 :
 "USD"
 17
 :
 "e:595543273"
 22
 :
 "4"
 30
 :
 "XVIE"
 34
 :
 "2"
 35
 :
 "8"
 37
 :
 "590247122"
 38
 :
 "100"
 39
 :
 "0"
 40
 :
 "2"
 44
 :
 "100"
 48
 :
 "MT02121114456"
 49
 :
 "Fats Fast Market"
 52
 :
 "20161114-11:12:23.273"
 54
 :
 "1"
 55
 :
 "MSFT"
 56
 :
 "CRIMEA"
 59
 :
 "0"
 60
 :
 "20161114-11:12:23"
 99
 :
 "0"
 110
 :
 "0"
 111
 :
 "0"
 150
 :
 "I"
 151
 :
 "100"
 336
 :
 "T"
 528
 :
 "A"
 584
 :
 "af_XVIE_1"
 911
 :
 "2"
 Client
 :
 "CRIMEA"
 Filled
 :
 "0"
 Market
 :
 "XVIE"
 NO
 :
 "590247122"
 Price
 :
 "100"
 Qty
 :
 "100"
 Side
 :
 "1"
 State
 :
 "0"
 Symbol
 :
 "MSFT"
 TransactTime
 :
 "20161114-11:12:23"
 Type
 :
 "2"
 id
 :
 "transactionsModelext-135-1"
 */
