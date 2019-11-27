/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.news.News', {
    extend: 'Ext.Container',
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },

    requires: [
        'Ext.layout.container.Fit',
        'top.view.news.NewsController',
        'top.view.news.NewsModel',
        'top.view.news.NewsProviders',
        'top.store.YahooLookupStore'
    ],

    viewModel: {
        type: 'news'
    },
    onlySymbolNews: false,
    showToolbar: true,
    showTicker: true,
    isWindowed:true,
    controller: 'news',
    layout:{
        type:'border'
    },



    initComponent: function() {
        var me = this;
        var modif = 'ticker_' + Ext.id();
        var tickerDiv = 'tickerDiv'+  modif;
        var scrolldiv0 = 'scrolldiv0'+  modif;
        var scrolldiv1 = 'scrolldiv1'+  modif;

        this.mixins.basewindow.setWinConfig({
            title:STRINGS.get('news'),
            iconCls:'icon-news',
            width:650,
            height:550,
            animCollapse:false,
            border:false,
            layout:'fit',
            layoutable:true,
            showLoading:true,
            isWindowed:true,
            needSnapshot:true

        });
        var model = me.getViewModel();

        var position, hideHeader ,gridHeight, listeners;
        if (!me.onlySymbolNews) {
            me.gridNews = me.controller.createGrid(model.getStore('storeNews'), 'center', true, me.symbol ? '70%' : '90%', {});
            position = 'north';
            hideHeader = true;
            gridHeight = me.symbol ? '30%' : 32;
            listeners = {
                columnresize: function (headerContainer, column, width) {
                    var field = me.gridNews.query('[name=' + column.dataIndex + ']')[0];
                    if (field) {
                        field.setWidth(width);
                    }

                }
            }
        } else {
            position = 'center';
            hideHeader = false;
            gridHeight = '100%';
            listeners = {};
            me.showTicker = false;
        }
        me.gridSymbolNews =  me.controller.createGrid(model.getStore('storeSymbolNews'), position, hideHeader,   gridHeight, listeners,
            {
                tbar: {
                    hidden: !me.showToolbar,
                    items: [{
                        fieldLabel: '',
                        labelWidth: 10,
                        trigger1Cls: 'x-form-clear-trigger',
                        store: Ext.create('top.store.YahooLookupStore'),// {type:'yahoolookup'},
                        viewModel: 'marketgrid',
                        xtype: 'combobox',
                        emptyText: 'Symbol',
                        typeAhead: true,
                        reference: 'lookupSymbol',
                        minChars: 2,
                        triggerAction: 'query',
                        hideTrigger: true,
                        displayField: 'name',
                        queryParam: 'q',//query',
                        valueField: 'name',
                        width: 100,
                        matchFieldWidth: false,
                        labelWidth: 10,
                        listConfig: {
                            loadingText: 'Searching...',
                            emptyText: 'No matching posts found.',
                            width: 400,
                            getInnerTpl: function () {
//                                return '<div style="overflow:hidden"><div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;float:left;overflow:hidden;white-space:nowrap; width:100px">{symbol}</div><div style="text-overflow: ellipsis;overflow:hidden;white-space:nowrap;padding;float:left;width:200px">{name}</div><div style="overflow:hidden;float:right;width:80px;color:#BBB;text-align:right">{exch}</span></div></div>';
                                return '<div style="display:table;width:100%" class="top_symbol_lookup_{exch}">'+
                                    '<div style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{country}.png) left center no-repeat;padding-left:18px;text-overflow: ellipsis;overflow:hidden;white-space:nowrap;dispaly:table-cell; width:80px">{displaySymbol}</div>' +
                                    '<div style="text-overflow: ellipsis;overflow:hidden;display:table-cell;text-align:left;white-space: nowrap;width: 200px;min-width:200px;max-width:200px">{name}</div>' +
                                    '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">' +
                                    "<tpl if='yahoo'>" +
                                    '<img src="resources/images/topFeedInternet.jpg" style="vertical-align: middle;"/>{server}</div>' +
                                    "<tpl elseif='src == \"iex\"'>" +
                                    '<svg viewBox="0 0 5 5" style="{groupHide};width: 16px; height: 16px; vertical-align: middle; background-color: rgb(255, 210, 110);"><path d="M0,0v5h5V0H0z M4,4H2V3H1V1h3V4z" fill="#ffa200"></path></svg>{server}</div>' +
                                    "<tpl else>" +
                                    '<img src="resources/images/topLogoFIX.png" style="vertical-align: middle;" />{server}</div>' +
                                    '</tpl>' +
                                    '<div style="display:table-cell;overflow:hidden;width:80px;color:{clr};text-align:right">{exch}</div></div>';
                            }
                        },
                        listeners: {
                            select: 'lookupSymbolHandler',
                            //collapse: 'collapseLookupSymbolHandler'
                            beforequery: 'beforequeryLookupSymbol'
                        }
                         },
                        {
                            xtype: 'button',
                            handler: 'testAdd',
                            hidden: true
                        },
                        {
                            xtype:'tbfill' },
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
            }

        );




        me.modif = Ext.id();
        me.items = [
            me.gridSymbolNews,
            me.gridNews,

            {
                border:0,
                layout:{
                    type:'hbox',
                    padding:'0 5',
                    border:0,
                    align:'middle'

                },
                listeners:{
                    resize: {scope: me.controller, fn:me.controller.resizeHandler}
                },
                region:'south',
                hidden : !me.showTicker,
                items:[
                    {
                        border:0,
                        padding:'2 2 0 0',
                        id:'tickerPanel'+me.modif,

                        html:'<div id="tickerDiv'+me.modif +'" class="stilmsg" style="position:relative;overflow:hidden;width:' + me.controller.startWidth + 'px;height:18px;clip:rect(0 ' + me.startWidth + 'px 18px 0);">\
                            <div id="scrolldiv0'+me.modif +'"  class="news-ticker" style="position:absolute;overflow:hidden;width:' + me.controller.startWidth + 'px;height:18px"></div>\
                            <div id="scrolldiv1'+me.modif +'" class="news-ticker" style="position:relative;height:18px;"></div>\
                        </div>',
                        flex:1
                    },
                    {
                        xtype:'button',
                        hidden:!me.isWindowed,
                        text: STRINGS.get('providers'),
                        handler:function () {
                            WINDOWSMNG.createWindow('top.view.news.NewsProviders', {news:me.controller});

                        }
                    }
                ]
            }
        ]
//
        //




        this.callParent(arguments);


    }
});
