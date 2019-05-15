Ext.define("top.view.portfolio.portfolioContent", {
    extend:'Ext.grid.Panel',
    requires:['Ext.grid.Panel', 'Ext.Action', 'Ext.grid.plugin.DragDrop',
        'top.view.portfolio.portfolioContentController', 'top.plugins.columnsPanel'],
    controller: 'portfoliocontent',
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },
    plugins: ['gridcolumnspanel'],
    width:1000,
    shrinkWrap:1,
    stripeRows:true,
    columns:[],
    viewModel:{},
    isWindowed:true,
    tbar:{
        padding:2,
        margin:0,
        reference: 'tbar',
        items :[
            {

                xtype:'image',
                src:'',//Images/Flags/50x50/Canada.png',
                padding: 0,
                width:40,
                reference:'flag',
                height:40
            },
            {
                xtype: 'container',
                reference: 'barInfo',
                html : '',
                width:130,
            },

            {
                padding:5,
                xtype: 'combobox',
                fieldLabel: 'Portfolio',
                reference:'portfolios',
                name: 'portfolios',
                displayField: 'name',
                labelWidth:60,
                width:200,
                valueField: 'portfolio_id',
                store: {
                    fields:['portfolio_id', 'name', 'portfolio_type'],
                    data: []
                },

                typeAhead: true,
                queryMode: 'local',
                listeners:{
                    // beforequery : 'beforequeryPortfolioHandler',
                    select:'selectPortfolioHandler'
                    // specialkey:'specialkeyPortfolioHandler'

                }
            },
             {
                bind: {text:'{portfolioCharts}'},
                iconCls:'icon-portfolio',
                menu:[
                    {
                        bind: {text:'{currencyExposure}'},
                        iconCls:'icon-portfolio',
                        handler: function (item){
                            var form = item.up('grid');
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioCurrencyExposure', form ?{portfolio_id:form.controller.portfolio_id,  record:form.record} : null)
                        }
                    },
                    {
                        bind: {text:'{largestHoldings}'},
                        iconCls:'icon-portfolio',
                        handler: function (item){
                            var form = item.up('grid');
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioLargestHoldings', form ?{portfolio_id:form.controller.portfolio_id,  record:form.record} : null)
                        }
                    },
                    {
                        bind: {text:'{sectorChart}'},
                        iconCls:'icon-portfolio',
                        handler: function (item){
                            var form = item.up('grid');
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioSectorChart', form ?{portfolio_id:form.controller.portfolio_id,  record:form.record} : null)
                        }
                    },
                    {
                        bind: {text:'{portfolioRegion}'},
                        iconCls:'icon-portfolio',
                        handler: function (item){
                            var form = item.up('grid');
                            WINDOWSMNG.createOneWindow('top.view.portfolio.portfolioRegionChart', form ?{portfolio_id:form.controller.portfolio_id,  record:form.record} : null)
                        }
                    },
                    {
                        bind: {text:'Perfomance Chart'},
                        iconCls:'icon-portfolio',
                        handler:function (item) {
                            var form = item.up('grid');
                            WINDOWSMNG.createOneWindow('top.view.portfolio.perfomanceChart',  form ?{portfolio_id:form.controller.portfolio_id,  record:form.record} : null);
                        }
                    },
                    {
                        bind: {text:'{assetType}'},
                        iconCls:'icon-portfolio',
                        hidden: true,
                        handler:function (item) {
                            //me.windowsMng.createWindow('top.components.portfolioAssetTypeChart');
                        }
                    }

                ]
            },

            {
                xtype:'tbfill'
            },

          {
            xtype:'button',
            enableToggle: true,
            scale: 'small',
            text:null,
            bind: {tooltip:'{slave}'},
            reference: 'dynamicButton',
            iconCls:'icon-slave',
            componentCls: 'dynamic-button',
            handler: 'dynamicButton'
          },
          /*{
            xtype:'button',
            enableToggle: true,
            scale: 'small',
            bind: {tooltip:'{master}'},
            text:null,
            reference: 'dynamicMaster',
            iconCls:'icon-master',
            componentCls: 'dynamic-button',
            handler: 'dynamicButtonMaster'
          },*/
            {
                iconCls:'icon_tools',
                reference:'settingsButton',
                bind: {text: '{settings}'},
            }
        ]
    },

    viewConfig:{
        getRowClass:function (record, rowIndex, rowParams, store) {
            if (record.get('css') != null) {
                return record.get('css');
            }
        },
        plugins: {
            ptype: 'gridviewdragdrop',
            ddGroup: 'portDD',
            enableDrop: true,
            enableDrag: false
        },
        listeners: {
            beforedrop: 'beforeDropProvider',
            itemcontextmenu: 'showGridContextMenu',
            select: 'selectGridRow',
        },
   },



    initComponent:function() {
        var me = this;
        this.mixins.basewindow.setWinConfig({
            width:600,
            height: me.isWindowed ? 500  : undefined,
            iconCls:'icon-tradingbox',
            animCollapse:false,
            border:false,
            needSnapshot:true,
            layoutable:true,
            isWindowed:true,
            title: STRINGS.get('portfolioContent'),
            layout:'fit'
        });

        me.controller.prepareGrid.call(me.controller);

        this.callParent(arguments);
    }

});
