Ext.define('top.view.portfolio.portfolioBaseChart', {
    extend: 'Ext.form.Panel',
    requires: ['top.model.portfoliosModel'],
    bodyPadding: 2,
    border: false,
    changes: {},
    statics: {
        numb: 0
    },
    mixins: {
        basewindow: 'top.mixins.BaseWindow'
    },
    showPorfolioSelector: true,

    getWinConfig: function (par) {
        var obj = {
            width: 600,
            height: 400,
            animCollapse: false,
            border: false,
            needSnapshot: true,
            showLoading: true,
            maximizable: true,
            layoutable: true,
            layout: 'fit'
        };
        Ext.apply(obj, par);
        return obj;
    },


    initComponent: function () {
        var me = this;

        me.data = [];
        me.chartType = me.chartType || 'column';
        me.initialized = false;
        me.comboInitialized = false;
        me.chartInitialized = false;
        me.hasData = false;
        me.H = me.H || 30;
        this.items = [
            {
                html: '<div id="' + me.containerName + '" style="height: 500px; width:100%"></div>'

            }
        ];
        this.tbar = {
            id: me.topbarName,
            height: 30,
            items: []
        };

        me.on('resize', function (view, width, height, oldWidth, oldHeight) {
            this.sizes = [width, height];
            if (this.chart)
                this.setChartSize();
        }, me);

       CONTROLLER.getPSService().init(function () {
         me.portfolios = CONTROLLER.psService.portfolios;
         me.requestData();
       });

        me.plotOptions = {
            column: {
                colorByPoint: true,
                series: {
                    dataLabels: {
                        enabled: true,
                        format: '<b>{point.name}</b>: {point.y:.1f}'
                    }
                }
            },
            pie: {
                allowPointSelect: true,
                cursor: 'pointer',
                series: {
                    dataLabels: {
                        enabled: true,
                        format: '<b>{point.name}</b>: {point.y:.1f}'
                    }
                }
            },
            line: {
                series: {
                    label: {
                        connectorAllowed: false
                    }
                }
            },


        };

        me.on('viewready', function () {
            var me = this,
                w = me.view.up('window');
            //    me.setIconCls('icon-portfolio');
            w.on("maximize", function () {
                me.sizes = [w.width, w.height];
                if (me.chart)
                    me.setChartSize();
            });
            if (!me.isWindowed) {
                me.initialized = true;
            }
        })

        if (!me.isWindowed) {
            me.initialized = true;
        }

        this.mixins.basewindow.setWinConfig(me.getWinConfig());

        this.callParent(arguments);
    },
    actualID: function () {
        return this.record ?
            this.record.portfolio_id : this.portfolio_id;
    },

    setTitle: function(name) {
      var w = this.up ? this.up('window') : this.view.up('window');
      if (w){
        w.setTitle(name);
      }
    },
    requestData: function () {
        var me = this,
            isNotFirst = false,
            params = {
                PORTFOLIO_ID: me.actualID(), WHAT: 'ALL', REQUEST_TYPE: 0,
                MARKET_PRICE: SETTINGS.portfolio.marketPrice, BASE_PRICE: SETTINGS.portfolio.basePrice
            },
            subParams = Object.assign({}, params, {REQUEST_TYPE: 1});
        me.setLoading(true);
        if (!me.dsPortfolios) {
            me.portfolioContentProcessBinded = me.portfolioContentProcess.bind(me);
            me.dsPortfoliosConfig = {
                load: 'PORTFOLIO_POSITIONS',
                loadParams: params,
                loadCallback: function (data) {
                    if (!me.closing) {
                        if (data && data.length > 0) {
                            me.portfolioContentProcessBinded(data);
                        }
                    }
                    me.setLoading(false);

                },
                subscribe: 'PORTFOLIO_POSITIONS',
                subscribeParams: subParams,
                subscribeCallback: function (data, oper) {
                    if (data && data.length > 0) {
                        if (isNotFirst) {
                            me.portfolioContentProcessBinded(data, oper);
                        }
                        isNotFirst = true;
                    }
                },
                unsubscribe: 'PORTFOLIO_POSITIONS',
                unsubscribeParams: {REQUEST_TYPE: 2, PORTFOLIO_ID: me.portfolio_id}
            };
            me.dsPortfolios = Ext.create('top.service.DataSubscriber');
            console.log('-->call me.dsPortfolios');
        } else {
            me.dsPortfolios.remove(me.dsPortfoliosConfig);
            me.gridData = [];
            me.changes = {};
            me.dsPortfoliosConfig.loadParams = params;
            me.dsPortfoliosConfig.subscribeParams = subParams;
            me.setLoading(true);
        }
        me.dsPortfolios.subscribe(me.dsPortfoliosConfig, {});
    },


    setChartData: function (record) {
        this.chartInitialized = false;
        if (record) {
            this.portfolio_id = record.portfolio_id;
            this.record = record;
        }
        this.data = [];
        if (this.combo) {
            this.combo.setValue(this.portfolio_id);
        }
        if (this.dsPortfolios) {
            this.dsPortfolios.remove(this.dsPortfoliosConfig);
        }
        this.requestData();
    },

    portfolioContentProcess: function (data, oper) {
        var me = this;
        console.log('$pf portfolioProcess' + oper + ' data length=' + data.length);
        if (!oper || oper == 1) { //full data
            me.setLoading(false);
            me.hasData = true;
            if (oper == 2) {
                Ext.each(data, function (d) {
                    me.appendChanges(d, oper);
                });
            } else {
                me.data = data;
            }
            if (me.initialized) me.initData();
        } else {
            if (oper) {
                Ext.each(data, function (d) {
                    me.appendChanges(d, oper);
                });
            }
        }
    },


    checkChanges: function () {
        var me = this;
        me.updateChartTimer = Ext.defer(function () {
            me.updateChartTimer = 0;
            me.applyChanges();
            me.checkChanges();
        }, 1000);
    },

    appendChanges: function (d, oper) {
        var me = this;
        if (typeof d === 'object') {

            var rec = me.changes[d.position_id];
            if (rec) {
                rec = {oper: oper, data: d};
            } else {
                me.changes[d.position_id] = {oper: oper, data: d};
            }
            me.applyChanges();
        }

    },


    applyChanges: function () {
        var me = this;
        if (_.size(me.changes) > 0) {
            Ext.iterate(me.changes, function (pkid, value) {
                var rec = _.find(me.data, function (d) {
                    return d.position_id == pkid;
                });
                if (value.data.op == 2) {
                    var ind = me.data.indexOf(rec);
                    if (ind >= 0) {
                        me.data.splice(ind, 1);
                    }
                } else {
                    if (value.oper == 1) {
                        //Add
                        me.data.push(value.data);
                    } else {

                        if (rec) {
                            if (value.oper == 2) {
                                Ext.apply(rec, value.data);
                            } else if (value.oper == 3) {
                                var ind = me.data.indexOf(rec);
                                if (ind >= 0) {
                                    me.data.splice(ind, 1);
                                }
                            }
                        } else {
                            if (!me.data) {
                                me.data = [];
                            }
                            me.data.push(value.data);
                        }
                    }
                }
            });
            if (me.chart && me.chart.series && !me.closing) {
                me.changes = {};
                me.prepareData(me.data).then(function (data) {
                    me.chartData = data;
                    if (!Array.isArray(me.chartData.data)) {
                        me.chart.series[0].setData(me.chartData.data);
                    } else {
                        me.chartData.data.forEach(function (data, i) {
                            me.chart.series[i].setData(me.chartData.data[i]);
                        })
                    }
                });
            }
        }

    },

    prepareData: function (data) {
        return Ext.Promise.resolve(data);
    },

    otherInitialized: function (callback) {
        callback();
    },

    initData: function (recreateChart) {
        var me = this;
        if ((this.initialized || recreateChart ) && this.hasData && !this.chartInitialized && !me.closing)
            me.otherInitialized(function () {
                me.chartInitialized = true;
                me.prepareData(me.data).then(function (data) {
                    me.chartData = data;
                    me.createChart(recreateChart);
                    if (this.isWindowed) {
                        me.portfolioComboInit();
                        WINDOWSMNG.on('portfolios_row_change', me.portfoliosRow_Change, me);
                    }
                })
            });

    },


    createChart: function (recreateChart) {
        var me = this;

        if (me.chart && !recreateChart) {
            me.chart.series[0].remove(false);
            var opts = {
                type: me.chartType,
                data: me.chartData.data
            }
            /*if (recreateChart) {
             opts.plotOptions = me.chartData.plotOptions || me.plotOptions;
             }*/
            me.chart.addSeries(opts, false);
            if (me.chartType == 'column')
                me.chart.xAxis[0].setCategories(me.chartData.categories, false);
            else
                me.chart.xAxis[0].setCategories([], false);
            me.chart.redraw();
        } else {
            if (me.chartType == 'pie')
                me.createPieChart();
            else if (me.chartType == 'column')
                me.createColumnChart();
            else if (me.chartType == 'line')
                me.createLineChart();
        }
        setTimeout(function () {
            me.setChartSize();
        }, 100);


    },

    createColumnChart: function () {
        var me = this,
            chartObj = {
                chart: {
                    renderTo: this.containerName,
                    alignTicks: false
                },

                exporting: {
                    enabled: false
                },
                credits: {
                    enabled: false
                },
                rangeSelector: {
                    enabled: false
                },
                navigator: {
                    enabled: false
                },
                legend: {
                    enabled: false
                },
                xAxis: {
                    categories: me.chartData.categories,
                    id: me.containerName + '_xAxis'

                },
                yAxis: {
                    title: ''
                },
                title: {
                    text: ''//Currency exposure'
                },
                scrollbar: {
                    enabled: false
                },
                plotOptions: (me.chartData.hasOwnProperty('plotOptions') ? me.chartData.plotOptions : me.plotOptions),
                series: [
                    {
                        type: 'column',
                        name: me.dataName,
                        data: me.chartData.data

                    }
                ]
            };
        if (me.chartParams) {
            Ext.apply(chartObj, me.chartParams);
        }
        me.chart = new Highcharts.Chart(chartObj);
        me.chart.skipValueInLegend = true;

    },

    createPieChart: function () {
        var me = this;
        chartObj = {
            chart: {
                renderTo: this.containerName,
                plotBackgroundColor: null,
                plotBorderWidth: null,
                plotShadow: false
            },
            title: {
                text: ''
            },
            exporting: {
                enabled: false
            },
            credits: {
                enabled: false
            },
            /* tooltip: {
             pointFormat: '{series.name}: <b>{point.y}</b>',
             percentageDecimals: 1
             },*/
            plotOptions: (me.chartData.hasOwnProperty('plotOptions') ? me.chartData.plotOptions : me.plotOptions),
            scrollbar: {
                enabled: false
            },
            xAxis: {
                categories: [],
                id: me.containerName + '_xAxis'

            },
            yAxis: {
                title: ''
            },

            series: [
                {
                    type: 'pie',
                    name: me.dataName,
                    data: me.chartData.data
                }
            ]
        };
        if (me.chartParams) {
            Ext.apply(chartObj, me.chartParams);
        }
        me.chart = new Highcharts.Chart(chartObj);
        me.chart.skipValueInLegend = true;
    },

    createLineChart: function () {
        var me = this,
            series = [];


        if (!Array.isArray(me.chartData.data)) {
            series.push(
                {
                    type: 'line',
                    name: me.dataName,
                    color:'#ff110c',
                    data: me.chartData.data[0]
                }
            )
        } else {
            me.chartData.data.forEach(function (data, i) {
                series.push(
                    {
                        type: 'line',
                        name: me.chartData.dataName ? me.chartData.dataName[i] : '',
                        color:['#ff110c', '#2032ff', '#20ff32', '#ff32ff'][i],
                        data: data
                    }
                )
            })
        }

        var chartObj = {
            chart: {
                renderTo: this.containerName,
                alignTicks: false
            },

            exporting: {
                enabled: false
            },
            credits: {
                enabled: false
            },
            rangeSelector: {
                enabled: false
            },
            navigator: {
                enabled: false
            },
            legend: {
                enabled: true
            },
            xAxis: {
                id: me.containerName + '_xAxis'

            },
            yAxis: {
                title: ''
            },
            title: {
                text: ''//Currency exposure'
            },
            scrollbar: {
                enabled: false
            },
            plotOptions: (me.chartData.hasOwnProperty('plotOptions') ? me.chartData.plotOptions : me.plotOptions),
            series: series

        };
        if (me.chartParams) {
            Ext.apply(chartObj, me.chartParams);
        }
        me.chart = new Highcharts.Chart(chartObj);
        me.chart.skipValueInLegend = true;

    },

    portfolioComboInit: function () {
        if (!this.closing && !this.comboInitialized && this.portfolios) {
            this.comboInitialized = true;
            var tbar = this.getDockedComponent(this.topbarName);
            var me = this;
            if (me.showPorfolioSelector) {
                var combo = new Ext.form.ComboBox({
                    store: Ext.create('Ext.data.Store', {
                        model: 'top.model.portfoliosModel',
                        data: CONTROLLER.psService.portfolios
                    }),
                    displayField: 'name',
                    valueField: 'portfolio_id',
                    labelWidth: 60,
                    fieldLabel: STRINGS.get('portfolio'),
                    queryMode: 'local',

                    listeners: {
                        select: function (combo, records, ndex) {
                            //console.log('$pf COMBO SELECT %j', records[0].data);
                            me.setChartData(records.data);
                        }

                    }

                });
                me.combo = combo;
                tbar.add(combo);

            }


            me.chartTypeHandler = function (item) {
                var type = item.config.data;
                me.chartType = type;
                me.rgroup.setIconCls(type == 'column' ? 'icon-chart_column' : 'icon-chart_pie');
                if (me.chartData) {

                    me.prepareData(me.data).then(function (data) {
                        me.chartData = data;
                        me.createChart();
                    })

                }

            }


            me.rgroup = Ext.create({
                text: STRINGS.get('chart'),
                iconCls: me.chartType == 'column' ? 'icon-chart_column' : 'icon-chart_pie',
                xtype: 'button',
                reference: 'chartType',
                hidden: me.chartType == 'line',
                menu: {
                    items: [
                        {
                            xtype: 'menucheckitem',
                            group: 'chartType',
                            iconCls: 'icon-chart_column',
                            text: STRINGS.get('column'),
                            data: 'column',
                            checked: me.chartType == this.config.data,
                            handler: me.chartTypeHandler
                        },
                        {
                            xtype: 'menucheckitem',
                            group: 'chartType',
                            iconCls: 'icon-chart_pie',
                            text: STRINGS.get('pie'),
                            data: 'pie',
                            checked: me.chartType == this.config.data,
                            handler: me.chartTypeHandler
                        }]
                }
            });


            /* var rgroup= Ext.create({
             xtype:'radiogroup',
             value: {pf_chart:me.chartType},
             labelWidth:60,
             style: {
             marginLeft: '10px'
             },
             width:200,
             vertical:false,
             fieldLabel:STRINGS.get('chartType'),

             items:[
             {boxLabel:STRINGS.get('column'), name:'pf_chart', inputValue:'column',width:70},
             {boxLabel:STRINGS.get('pie'), name:'pf_chart', inputValue:'pie',width:70}
             ],
             listeners:{
             change:function (fld, newValue, oldValue, eOpts) {
             me.chartType = newValue.pf_chart;
             if(me.chartData){
             me.chartData = me.prepareData(me.data);
             me.createChart();
             }
             }
             }
             });*/
            tbar.add(me.rgroup);

            tbar.add({xtype: 'tbfill'});
            tbar.add(
                {
                    xtype: 'button',
                    enableToggle: true,
                    iconCls: 'icon-dynamic',
                    pressed: me.isDynamic,
                    text: STRINGS.get('dynamic'),
                    handler: function (btn) {
                        me.isDynamic = btn.pressed;
                        if (me.isDynamic && me.currentPortfolioRecord) {
                            me.setChartData(me.currentPortfolioRecord);
                        }
                    }
                }
            )
            /* rgroup.setStyle({top:'3px'});
             var bodyEl = rgroup.el.select('#'+rgroup.id+'-bodyEl');
             Ext.each(rgroup.items.items, function(item){
             item.el.select('#'+item.id+'-boxLabelEl').setStyle({marginTop:'0px'});
             });*/
            me.portfolio_id = me.actualID()
            if (me.portfolio_id && combo) {
                combo.setValue(me.portfolio_id);
            }

        }
    },

    setChartSize: function () {

        if (this.chart && this.sizes) {
            this.chart.setSize(this.sizes[0], this.sizes[1] - this.H);
            // console.log('set size ' + this.sizes[0], this.sizes[1]);
            //this.chart.redraw();
        }
    },

    onWinDragEnd: function () {
        if (this.chart && this.sizes) {
            this.setChartSize();
        }
    },

    onShowWin: function () {
        this.initialized = true;
        var w = this.up('window');
        w.dd.addListener('dragend', this.onWinDragEnd, this);
        w.setIconCls('icon-portfolio');

        // console.log('onShowWin');
        this.initData();

    },
    portfoliosRow_Change: function (rowObj) {
        var me = this;
        if (!me.up('window') || !me.up('window').isVisible()) {
            return;
        }
        if (me.isDynamic) {
            me.setChartData(rowObj.record);
        } else {
            me.currentPortfolioRecord = rowObj.record;
        }
    },

    onCloseWin: function () {
        var me = this;
        me.closing = true;
        if (me.up('window') && me.up('window').dd) {
            me.up('window').dd.removeListener('dragend', me.onWinDragEnd, me);
        }
        me.data = [];
        if (me.updateChartTimer) {
            clearTimeout(me.updateChartTimer);
        }
        if (me.dsPortfolios) {
            me.dsPortfolios.remove(me.dsPortfoliosConfig);
        }

        if (me.dsPortfoliosContent) {
            me.dsPortfoliosContent.remove(me.dsPortfoliosContentConfig);
        }
        if (me.isWindowed) {
            WINDOWSMNG.un('portfolios_row_change', me.portfoliosRow_Change, me);
        }
        me.destroy();
    }
})
;