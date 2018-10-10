Ext.define('top.view.main.Main', {
    extend: 'Ext.container.Container',
    xtype: 'app-main',

    requires: [
        'Ext.layout.container.Border',
        'Ext.toolbar.Fill',
        'Ext.toolbar.TextItem',
        'Ext.toolbar.Toolbar',
        'top.view.main.MainContainer',
        'top.view.main.MainController',
        'top.view.main.MainModel',
        'top.view.main.StatusBar',
        'top.view.marketgrid.MarketGrid',
        'top.view.option.Option',
        'top.view.news.News',
        'top.view.intradaychart.IntradayChart',
        'top.view.settings.Settings',
        'top.service.FixWSClient',
        'top.view.historychart.HistoryChart',
        'top.view.depth.depth',
        'top.view.transactions.transactions',
        'top.view.order.staticOrderWin',
        'top.view.forex.ForexWin',
        'top.view.forex.ForexOneWin',
        'top.view.portfolio.portfolioManager',
        'top.view.tools.FixLog',
        'top.view.tools.ImportTrades'
    ],

    controller: 'main',
    viewModel: 'main',
    layout: 'border',
    cls:'body_bkg',
    ui: 'navigation',

    afterRender: function(){
        this.callParent(); // always!!
        this.bindKeyMap();
    },
    bindKeyMap: function() {
        var me = this;
        if(me.keyMap) {
            me.keyMap.enable();
            return;
        }
        me.keyMap = Ext.create('Ext.util.KeyMap', Ext.getBody(),{
            scope: me,
            key: 120, //Ext.EventObject.F9,
            ctrl:true,
            fn: function() {
                var imp = Ext.create('top.view.tools.ImportTrades', {});
                imp.show();
            },
            defaultEventAction: "stopEvent"
        });
    },
    initComponent : function(){
        me = this;
        function getStr(key) {
            return STRINGS.get(key);
        }



        me.items=[
            Ext.create('top.view.main.MainContainer', {
                region:'center',
                bodyCls:'body_bkg',
                id:'centerRegion',
                reference : 'centerRegion',
                split:false,
                listeners:{
                    resize:{
                        fn:WINDOWSMNG.resizeHandler,
                        scope:WINDOWSMNG
                    },
                    render: {
                      fn: me.controller.renderHandler,
                      scope:   me.controller
                    }
                }
            }),
            {
                region: 'north',
                xtype: 'toolbar',
                split: false,
                height:32,
                items: [
                    {
                        text: getStr('windows'),
                        iconCls: 'icon-data',
                        menu: {
                            items: [
                                {
                                    text: getStr('marketPage'),
                                    iconCls: 'icon-stock',
                                    handler: 'showMarketGrid'
                                },
                                {
                                    text:getStr('staticOrder'),
                                    iconCls:'icon-order',
                                    handler: 'showStaticOrder'
                                },
                                {
                                    text:getStr('optionWindow'),
                                    iconCls:'icon-order',
                                    handler: 'showOptionWindow'
                                },
                                {
                                    text:getStr('intradayChart'),
                                    iconCls:'icon-intraday-chart',
                                    handler: 'showIntradayChart'
                                },
                                {
                                    text:getStr('historyChart'),
                                    iconCls:'icon-history-chart',
                                    //disabled:true,
                                    handler:'showHistoryChart'
                                },
                                {
                                    text:getStr('transactions'),
                                    iconCls:'icon-transaction',
                                    handler:'showTransactions'
                                },
                                {
                                    text:getStr('news'),
                                    iconCls:'icon-news',
                                    handler:'showNews'
                                },
                                {
                                    text:getStr('forex'),
                                    iconCls:'icon-tradingbox',
                                    //hidden: true,
                                    handler: 'showForex'
                                },
                                {
                                    text:getStr('portfolio'),
                                    iconCls:'icon-portfolio',
                                    handler:'showPortfolio'
                                },
                                {
                                    text:getStr('portfolioContent'),
                                    iconCls:'icon-portfolio',
                                    handler:'showPortfolioContent'
                                },
                                '-',
                                {
                                    text:getStr('fixLog'),
                                    iconCls:'icon-fix',
                                    handler:'showLogWin'
                                }

                            ]
                        }
                    },
                    /*{
                        text:getStr('layout'),
                        menu:{
                            items:[
                                {
                                    xtype:'menucheckitem',
                                    group:'layoutScreen',
                                    value:0,
                                    text :'2column',
                                    checkHandler:'setLayout'
                                },
                                {
                                    text :'2column+footer',
                                    xtype:'menucheckitem',
                                    group:'layoutScreen',
                                    value:1,
                                    checkHandler:'setLayout'
                                },
                                {
                                    text :'2column+2row',
                                    xtype:'menucheckitem',
                                    group:'layoutScreen',
                                    value:2,
                                    checkHandler:'setLayout'
                                }
                            ]
                        }
                    },*/
                    {
                        text:getStr('settings'),
                        iconCls:'icon-parameters',
                        handler:function(){
                            WINDOWSMNG.createOneWindow('top.view.settings.Settings');
                        }
                    },
                    {
                      iconCls:'icon-order',
                      style: {
                        'background-color':'#b2a2c7',
                        padding:'3px',
                        border: '1px',
                        cursor:'pointer'
                      },
                      baseCls:'null',
                      text:STRINGS.get('addTrade'),
                      handler:function () {
                          WINDOWSMNG.recreateOneWindow('top.view.order.orderWin', {isLookup:true, isTrade:true });
                      }
                    },
                    {
                        text:getStr('WS'),
                        hidden:true,
                        handler:function(){
                            /*if(!me.fixWS || !me.fixWS.connected) {
                                me.fixWS = Ext.create('top.service.FixWSClient');
                                me.fixWS.on('socketconnect', function(){
                                    me.fixWS.login();
                                })
                                me.fixWS.on('msg', function(m) {
                                    console.log(m);
                                });
                                me.fixWS.on('msg_A', function(m) {
                                    console.log('msg_A ', m);
                                    me.fixWS.send({  '35': 'x', '320': '1', '559': '0'});
                                });
                            } else {
                                me.fixWS.login();
                            }
*/
                            function onSubscribe(data,isChanges) {
                                console.log(data);
                            }
                            var par = {
                                url: 'https://api.iextrading.com/1.0/stock/msft/quote',
                                subscribe: onSubscribe
                            }
                            Ext.create('top.service.IEXUrlSubscriber', par);
                            par = {
                                url: 'https://api.iextrading.com/1.0/stock/msft/quote',
                                subscribe: onSubscribe
                            }
                            setTimeout( function() {
                            var par2 = Object.assign({}, par, {url: 'https://api.iextrading.com/1.0/stock/aa/quote'});
                            Ext.create('top.service.IEXUrlSubscriber', par2 );

                            }, 180000);


                        }
                    },
                    {
                        xtype:'tbfill' },
                    {text:'<b>' + user_name  + '</b> | ',
                        xtype:'tbtext'},
                    {
                        text:getStr('logout'),
                        iconCls:'icon-logout',
                        handler:'logoutHandler'
                    }
                ]
            },
            {
                region: 'south',
                split: false,
                items:[ Ext.create('top.view.main.StatusBar', {
                    defaultText:getStr('connecting'),
                    id:'screen-tabs',
                    reference : 'screenTabs',
                    items:[
                    ]
                })
                    ]
            }

        ];



        this.callParent(arguments);


    }



});
