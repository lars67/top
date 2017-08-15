/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.intradaychart.IntradayChart', {
    extend: 'Ext.panel.Panel',
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },

    requires: [
        'Ext.layout.container.Fit',
        'top.view.intradaychart.IntradayChartController',
        'top.view.intradaychart.IntradayChartModel',
        'top.view.intradaychart.lineOrder',
        'top.view.intradaychart.Util',
        'top.components.SymbolLookupCombobox'
    ],


    viewModel: {
        type: 'intradaychart'
    },

    controller: 'intradaychart',

    showToolbar:true,
    canChangeChartType: true,
    canAddTabs:true,
    isWindowed:true,


    listeners : {
        resize: 'resizeHandler'
    },

    items: [
        /* include child components here */
    ],
    initComponent: function() {
        var me = this;
        this.mixins.basewindow.setWinConfig({
            title: STRINGS.get('intradayChart'),//+ " "+ (par.items && par.items[0].record ? par.items[0].record.Symbol :''),
            iconCls:'icon-intraday-chart',
            width:650,
            height:550,
            animCollapse:false,
            border:false,
            layout:'fit',
            layoutable:true,
            isWindowed:true,
            showLoading:this.showLoading,//this.record != null,
            needSnapshot:true
        });
        this.callParent(arguments);

            me.lineOrders =[];
            me.newLineOrder = null,
            me.showOrdersTimer=0;

            me.needShowVolume = me.needShowVolume || SETTINGS.intradayChart.needShowVolume;
            me.grouping = true;
            me.showNavigator = true;
            me.chartType = 'area';

            me.chartContainerName='intraday-chart-container-' +  Ext.id();
            Ext.apply(this, {
                items: [
                    {html: '<div style="relative"><div id="' + this.chartContainerName + '" style="height: 900px; min-width: 500px; width:100%"></div></div>'}
                ],
                tbar:{
                    hidden: !me.showToolbar,
                    items:[
                        {
                            xtype:'button',
                            text:null,
                            hidden: !me.canAddTabs,
                            iconCls:'icon_add',
                            scale: 'small',
                            tooltip:STRINGS.get('addNewTab'),
                            handler: me.controller.addNewTab,
                            scope: me.controller

                        },
                        {

                            xtype: 'segmentedbutton',
                            reference: 'intradaytabs',
                            items: me.controller.prepareTabs(),
                            listeners: {
                                toggle: me.controller.toggleIChartTab,
                                scope:me.controller
                            }
                        },
                        {
                            xtype:'tbfill' },
                        {
                            fieldLabel: '',
                            labelWidth: 10,
                            hidden: !me.canAddTabs,
                            trigger1Cls: 'x-form-clear-trigger',
                            onTrigger1Click: function() {
                                this.clearValue();
                                me.controller.clearChart();
                            },

                            store: {type:'iexlookup'},// {type:'yahoolookup'},
                            viewModel: 'marketgrid',
                            xtype     : 'symbollookup',
                            emptyText : 'Symbol',
                            typeAhead : true,
                            reference: 'lookupSymbol',
                            minChars  : 2,
                            queryMode: 'local',
                            forceSelection: true,
                            triggerAction: 'all',
                            selectOnFocus:true,
                            hideTrigger   : true,
                            displayField  : 'name',
                            valueField  : 'name',
                            width:100,
                            matchFieldWidth: false,
                            listConfig:{
                                loadingText:'Searching...',
                                emptyText:'No matching posts found.',
                                width:400,
                                getInnerTpl:function () {
                                    return '<div style="overflow:hidden"><div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:100px">{symbol}</div><div style="text-overflow: ellipsis;overflow:hidden;white-space:nowrap;padding;float:left;width:200px">{name}</div><div style="overflow:hidden;float:right;width:80px;color:#BBB;text-align:right">{exch}</span></div></div>';
                                }
                            },
                            listeners:{
                                select:'lookupSymbolHandler',
                               // collapse: 'collapseLookupSymbolHandler',
                                beforequery:'beforequeryLookupSymbol',
                                keyup: {
                                    fn: 'directInputSymbolHandler',
                                    element: 'inputEl'
                                }
                            }
                        },
                        {
                            text: STRINGS.get('chart'),
                            iconCls: 'icon-chart_area',
                            hidden: !me.canChangeChartType,

                            menu: {
                                items: [
                                    {
                                        xtype: 'menucheckitem',
                                        group: 'chartType',
                                        iconCls: 'icon-chart_line',
                                        text: STRINGS.get('line'),
                                        data: 'Line',
                                        scope: me.controller,
                                        checked: me.chartType == this.config.data,
                                        handler: me.controller.chartTypeHandler
                                    },
                                    {
                                        xtype: 'menucheckitem',
                                        group: 'chartType',
                                        iconCls: 'icon-chart_area',
                                        text: STRINGS.get('area'),
                                        data: 'Area',
                                        scope: me.controller,
                                        checked: me.chartType == this.config.data,
                                        handler: me.controller.chartTypeHandler
                                    },
                                    {
                                        xtype: 'menucheckitem',
                                        group: 'chartType',
                                        text: STRINGS.get('candlestick'),
                                        iconCls: 'icon-chart_candlestick',
                                        text: STRINGS.get('candlestick'),
                                        checked: me.chartType == this.config.data,
                                        data: 'Candlestick',
                                        scope: me.controller,
                                        handler: me.controller.chartTypeHandler
                                    },
                                    {
                                        xtype: 'menucheckitem',
                                        group: 'chartType',
                                        iconCls: 'icon-chart_hloc',
                                        text: STRINGS.get('ohlc'),
                                        data: 'Ohlc',
                                        checked: me.chartType == this.config.data,
                                        scope: me.controller,
                                        handler: me.controller.chartTypeHandler
                                    }
                                ]
                            }

                        },
                        {
                            xtype:'button',
                            text:STRINGS.get('trade'),
                            itemId: 'btnTrade',
                            reference: 'btnTrade',
                            disabled:true,
                            menu:{
                                items:[
                                    {
                                        text:STRINGS.get('buy'),
                                        cls: 'buyBtn',
                                        data:'buy',
                                        iconCls:'icon-buy',
                                        handler:me.controller.tradeFromChartmHandler,
                                        scope:me.controller
                                    },
                                    {
                                        text:STRINGS.get('sell'),
                                        data:'sell',
                                        cls: 'sellBtn',
                                        iconCls:'icon-sell',
                                        handler:me.controller.tradeFromChartmHandler,
                                        scope:me.controller
                                    }
                                ]
                            }
                        },
                        {
                            xtype:'button',
                            enableToggle: true,
                            scale: 'small',
                            tooltip:STRINGS.get('slave'),
                            text:null,
                            reference: 'btnDynamic',
                            iconCls:'icon-slave',
                            componentCls: 'dynamic-button',
                            hidden:!me.isWindowed,
                            scope: me.controller,
                            handler: function (btn) {
                                me.controller.setDynamic(btn.pressed);
                            }
                        }
                    ]

                }

            });

            this.callParent(arguments);


            Ext.defer(function() {
                me.controller.setTab(0);
            }, 500);
        }


});