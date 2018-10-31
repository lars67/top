/**
 * Created by Victor on 12.07.2015.
 */
Ext.define('top.view.news.NewsController', {
    extend: 'Ext.app.ViewController',
    alias: 'controller.news',
    statics:{
        rulesAdded:false
    },
    defaultSort: 'datedesc',
    /**
     * Called when the view is created
     */
    init: function() {
        var me = this;
        me.startWidth = 300;
        me.setNewsRules();
        me.newsService =  Ext.create('top.service.News', {actualProviders: me.view.actualProviders});
        me.newsSymbolLoader = me.newsService.initLoaderSymbolNews();
        me.dynamic = !!me.view.dynamic;
        me.lookupReference('btnDynamic').setPressed(!!me.dynamic);
        if (me.view.isWindowed) {
            WINDOWSMNG.on('marketgrid_row_change', me.marketgridRowChange, me);
            WINDOWSMNG.on('portfolio_content_row_change', this.marketgridRowChange, me);
        }
        Ext.defer(function(){
            var store = me.lookupReference('lookupSymbol').getStore();
            store.getProxy().setUrl(SETTINGS.loginUrl+'/top/lookup/all');
            me.lookupReference('lookupSymbol').focus();
            me.view.up('window').on('activate', me.onWindowActivate, me);
        }, 1000);


    },
    startTicker: function(me){
        if (_.isUndefined(me.tickerStartTimer)) {
                me.tickerStartTimer = Ext.defer(function () {
                me.tickerStartTimer = 0;
                me.ticker.start(me.startWidth);
            }, 5000);
        }
    },
    setNewsRules:function(){
        if (!top.view.news.NewsController.rulesAdded){
            top.view.news.NewsController.rulesAdded = true;
            var headElem = document.getElementsByTagName("head")[0],
                styleElem = $("<style>").attr("type", "text/css").appendTo(headElem)[0],
                rules = [], index = 0;
            for (var i = 1; i < 500; i++) {
                rules.push(Ext.String.format('.top-news .x-grid-item-container table:nth-child({0}) { \
                -webkit-transform: translate3d(0, {1}%, 0); \
                -moz-transform: translate3d(0, {1}%, 0); \
                -ms-transform: translate3d(0, {1}%, 0); \
                transform: translate3d(0, {1}%, 0); \
            }', i, 100 * (i - 1)));
            }

            if (styleElem.styleSheet) {
                styleElem.styleSheet.cssText = rules.join("\n");
            } else {
                styleElem.textContent = rules.join("\n");
            }
        }
    },
    animateRec : function(rec, repeated) {
        var me = this;
        Ext.defer(function(){
            if (!me.view) {
                me.animateRec(rec, true);
            } else {
                var row = me.view.gridNews.getView().getRowByRecord(rec);
                if(row){
                    el = Ext.fly(row);
                    el.highlight("#ffffaa", {duration: 1200});
                    console.log('highlight');
                } else if (!repeated){
                    me.animateRec(rec, true);
                }
            }
        }, 50)
    },

    addProviderNews: function (data, provider, skipTicker, onlyTicker) {
        var me = this;
        if (onlyTicker && me.view.showTicker){
            me.addTickerNews(data);
        } else {
            console.log("addProviderNews %s: %j", provider, data)
            if (data.length > 0) {
                if (me.view.gridNews) {
                    if (me.delayedNews && me.delayedNews.length > 0) {
                        data = data.concat(me.delayedNews);
                        me.delayedNews = [];
                    }

                    me.view.gridNews.suspendEvents();
                    var today = new Date();
                    data.forEach(function(d){
                        var rec = me.view.gridNews.store.add(d);
                        me.animateRec(rec[0]);
                        if (!skipTicker && me.view.showTicker && today.getTime() - d.date.getTime() < 900000){
                            me.ticker.addNews(d);
                        }
                        //topnews
                    })
                    me.view.gridNews.resumeEvents();
                    if (me.view.gridNews.getView().getFirstVisibleRowIndex() == 0 &&
                        !me.currentSort || (me.currentSort && me.currentSort==me.defaultSort)){
                        me.view.gridNews.getView().scrollRowIntoView(0);
                    }
                } else {
                    if (!me.delayedNews) {
                        me.delayedNews = data;
                    } else {
                        me.delayedNews = me.delayedNews.concat(data);
                    }
                }
            }
        }

    },

    addTickerNews: function (data) {
        var me = this;
        data.forEach(function(d){
            me.ticker.addNews(d);
        });
    },

    resizeHandler:function (view, width, height, oldWidth, oldHeight) {
        var me = this;
    if (me && me.ticker && me.view.showTicker)
        me.ticker.setWidth(width);
        me.startWidth = width;
    },
    
    createGrid: function(store, region, hideHeaders, percent, listeners, properties){
    //title, link,description, date , provider, country, readed
        var me = this;
        listeners.itemdblclick = function (view, rec) {
        if (rec.data.link) {
            window.open(rec.data.link, '_blank');
        } else {
            loadSymbolArticle(rec.data);
        }
        if (!rec.data.readed) {
            var tr = view.getNode(rec);
            el = Ext.get(tr).select('td');
            el.addCls('news-readed-grid-row-color');
            for (var i = 0; i < el.elements.length; i++)
                Ext.get(el.elements[i]).addCls('news-readed-grid-row-color');
            DB.updateData('news', rec.data.link,{readed:true});
        }

    };
    if (region == 'north'){
            listeners.sortchange = function( ct, column, direction, eOpts ){
                console.log('sortchange');
                me.currentSort = (column.dataIndex+direction).toLowerCase();
                if (me.view.gridNews){
                    me.view.gridNews.store.sort(column.dataIndex, direction);
                }
            }
        } else {
                listeners.render = function( ct, eOpts ){

                 }


     };

    function isReaded(record) {
        return record.get('readed') ? 'news-readed-grid-row-color' : ''
    }

    function setDtMeta(rec, meta) {
        var c = isReaded(rec);
        if (c.length > 0)
            meta.tdCls = c;
    }


        var gridObj ={
        store: store,
        region: region,
        height: percent,
        split: true,
        hideHeaders: hideHeaders,
        cls: 'top-news',
        columns: [
            {
                header: 'Provider', dataIndex: 'provider',
                text: STRINGS.get('provider'),
                 menuDisabled: true,
                renderer: function (val, meta, rec) {
                    setDtMeta(rec, meta);
                    return Ext.String.format('<span style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;color:{2}">{0}</span>', val, rec.data.country.replace(" ", "-"),
                        rec.data.readed ? '#888888' : top.tools.Util.getTheme('textColor'));
                },


            },
            {
                header: 'Date', dataIndex: 'date',
                text: STRINGS.get('date'),
                menuDisabled: true,
                renderer: function (val, meta, rec) {
                    setDtMeta(rec, meta);
                    return Ext.util.Format.date(val, region == 'north' ? 'd m H:i' : 'H:i');
                }
            },
            {
                header: 'Headline', dataIndex: 'description', flex: 1,
                text: STRINGS.get('headline'),
                menuDisabled: true,
                renderer: function (val, meta, rec) {
                    setDtMeta(rec, meta);
                    return  rec.data.title || val.replace(/<img[^>]*>/g,"").replace(/<[^>]*>/g, "");
                }
            }
        ],
        viewConfig: {
            stripeRows: false,
            getRowClass: function (record) {
                return isReaded(record);
            },

            listeners: {
                render: function (view) {
                    //var view = grid.getView();    // Capture the grid's view.
                    grid.tip = Ext.create('Ext.tip.ToolTip', {
                        target: view.el, // The overall target element.
                        delegate: view.itemSelector, // Each grid row causes its own seperate show and hide.
                        trackMouse: true, // Moving within the row should not hide the tip.
                        renderTo: Ext.getBody(), // Render immediately so that tip.body can be referenced prior to the first show.
                        listeners: {              // Change content dynamically depending on which element triggered the show.
                            beforeshow: function (tip) {
                                function setTip(){
                                    /*Ext.defer(function(){
                                        var h = Ext.get(tip.id+'-innerCt').getHeight();
                                        console.log('$$$$$$ tip>'+tip.id+ ' '+h+' '+ Ext.get(tip.id+'-outerCt').getHeight());
                                        Ext.get(tip.id+'-body').setHeight(h);
                                        Ext.get(tip.id).setHeight(h + 6);
                                    }, 1000);*/
                                 }
                                if (tip && tip.triggerElement) {
                                    var r = view.getRecord(tip.triggerElement);
                                    if (r) {
                                        tip.update(r ? r.get('description').replace(/<img[^>]*>/g,"").replace(/<[^>]*>/g, "") : '', false, setTip);

                                    }
                                }
                            }
                        }
                    });
                }
            }
        },
        listeners: listeners
    };
        if (properties) {
            Ext.apply(gridObj, properties);

        }

        var grid = Ext.create('Ext.grid.Panel', gridObj);
    return grid;
},

    /*added, removed:
     Active: true
     CountryCode: ""
     CountryName: "Sweden"
     FullName: "Breakit"
     Name: ""
     NewsSource: "http://breakit.se/feed/artiklar"
     Provider: ""
     Region: "Europe"
     Symbol: "Brt"
     allowDrag: true
     allowDrop: true
     checked: false
     children: null
     cls: ""
     depth: 3
     expandable: true
     expanded: false
     hicon: null
     href: ""
     hrefTarget: ""
     icon: ""
     iconCls: "icon-stock"
     id: "ext-223"
     index: 9
     isFirst: false
     isLast: true
     leaf: true
     loaded: false
     loading: false
     newState: false
     */

    applyProviders: function(added, removed){
        var  me = this, storeNews = me.view.gridNews.store;
        me.view.gridNews.suspendEvents();
        if (!me.ticker &&  me.view.showTicker && added.length > 0) {
            me.ticker = new me.Ticker(me.view.modif);
            me.startTicker(me);
        }
        for(var j =0; j < added.length; j++) {
            me.newsService.getProviderNewsFromDB(added[j], function (data, provider) {
                me.addProviderNews(data, provider);
            });
        }
        var removeLinks = [];
        for(var j =0; j < removed.length; j++) {
            var rkey = removed[j].Symbol;//NewsSource
            for (var i = storeNews.getCount() - 1; i >= 0; i--) {
                var r = storeNews.getAt(i);
                if (r.data.provider == rkey) {
                    storeNews.remove(r);
                    removeLinks.push(r.data.link);
                }
            }
        }
        me.view.gridNews.resumeEvents();
        me.newsService.applyProviders(added, removed, removeLinks);

    },

    deleteProvider: function(providerObj){
        var  me = this, storeNews = me.view.gridNews.store,
            removed = [providerObj];
        me.view.gridNews.suspendEvents();
        var removeLinks = [];
        for(var j =0; j < removed.length; j++) {
            var rkey = removed[j].data.Symbol;//NewsSource
            for (var i = storeNews.getCount() - 1; i >= 0; i--) {
                var r = storeNews.getAt(i);
                if (r.data.provider == rkey) {
                    storeNews.remove(r);
                    removeLinks.push(r.data.link);
                }
            }
        }
        me.view.gridNews.resumeEvents();
        me.newsService.deleteProvider(providerObj, removeLinks);

    },

    onShowWin: function() {
        var me = this;
        var Ticker = me.Ticker = function (mod) {
            var initialized = false;
            var running = false;
            var bwidth;// = startWidth;
            var bheight = 18;
            var bspeed = 1;
            var bpause = 2000;
            var tdiv, ticker0, ticker1;
            var ikjh = ikjj = jkkh = sizeleft = bsumsize = bdivmsg = bmsgtsize = 0;
            var betspa = 60;
            var newsArticles = [];
            var articles = [];
            var lastViewedNewsTime = (new Date()).getTime() - 600000;
            var me = this;
            var modif =mod;
            var tickerDiv = 'tickerDiv'+  modif;
            var scrolldiv0 = 'scrolldiv0'+  modif;
            var scrolldiv1 = 'scrolldiv1'+  modif;

            //    console.log('Ticker startWidth=' + startWidth);


            this.getArticleView = function (a) {
                // console.log('getArticleView %j', a);
                return Ext.String.format('<span style="background:url('+CONTROLLER.resourcePath+'/Images/Flags/16x16/{1}.png) left center no-repeat;padding-left: 18px;" onMouseover="bspeed=0;" onMouseout="bspeed=1" >{0}</span>',
                    a.title, a.country.replace(" ", "-"));
            }

            this.setSpeed = function (s) {
                bspeed = s;
            }

            this.setWidth = function (w) {
                bwidth = w;

                var ww = bwidth + "px";
                if (ticker0) {
                    tdiv.style.width = ww;
                    ticker0.style.width = ww;
                    ticker1.style.width = ww;
                    tdiv.style.clip = "rect(0 " + bwidth + "px, 18px 0)";
                }
            }

            this.addNews = function (article) {
                //  if (lastViewedNewsTime - article.date.getTime() < 0)//last 5min
                {
                    articles.push(article);
                    if (!running)
                        articles.sort(function (a, b) {
                            return a.date.getTime() - b.date.getTime();
                        });

                    newsArticles.push(me.getArticleView(article));
                    if (!running && initialized) {
                        ikjh = -1;
                        me.scroll();
                    }
                }
            }

            //this.scrollTask = new Ext.util.DelayedTask(function(){
            //	me.scroll();
            //});

            function createTip(target) {

                var tip = Ext.create('Ext.tip.ToolTip', {
                    target: target,//view.el, // The overall target element.
                    // delegate: view.itemSelector, // Each grid row causes
                    // its own seperate show and hide.
                    // trackMouse: true, // Moving within the row should not hide the tip.
                    renderTo: Ext.getBody(), // Render immediately so that tip.body can be referenced prior to the first show.
                    listeners: {              // Change content dynamically depending on which element triggered the show.
                        beforeshow: function (tip) {
                            if (tip) {
                                tip.update(me.tipText.replace(/<img[^>]*>/g, "").replace(/<[^>]*>/g, ""));

                            }
                        }

                    }
                });
                return tip;

            }

            me.tipText ='';
            var tip0 = createTip(scrolldiv0);
            var tip1 = createTip(scrolldiv1);

            this.scroll = function () {
                running = true;
                if (jkkh == 0 && parseInt(ticker1.style.left) <= bspeed || jkkh == 1 && parseInt(ticker0.style.left) <= bspeed) {
                    ikjj = ikjh;
                    if (ikjh == newsArticles.length - 1) {
                        lastViewedNewsTime = articles[articles.length - 1].date.getTime();
                        newsArticles = [];
                        articles = [];
                        running = false;
                        return;
                    }
                    else
                    if (ikjh < newsArticles.length - 1) {
                        ikjh++;
                        /*if (tip) {
                         var el = tip.getEl();
                         if (el) {
                         tip.setTarget(null);
                         el.remove();
                         }
                         }
                         tip = Ext.create('Ext.tip.ToolTip', {
                         target:jkkh == 0 ? scrolldiv0 : scrolldiv1,
                         html:articles[ikjh].description
                         });*/
                        me.tipText = articles[ikjh].description;
                    }
                    if (jkkh == 0)
                        jkkh = 1;
                    else
                        jkkh = 0;
                    if (jkkh == 0) {
                        ticker0.style.left = 0;
                        ticker1.style.left = 0;
                        ticker1.innerHTML = '<nobr>' + newsArticles[ikjj] + '</nobr>';
                        sizeleft = ticker1.offsetWidth - bwidth;
                        if (sizeleft > 0) {
                            sizeleft += betspa;
                            jkkh = 1;
                            ticker0.style.left = bwidth + "px";
                            ticker0.innerHTML = '<nobr>' + newsArticles[ikjh] + '</nobr>';
                        } else {
                            ticker1.style.left = bwidth + "px";
                            ticker1.innerHTML = '<nobr>' + newsArticles[ikjh] + '</nobr>';
                        }
                    } else {
                        ticker1.style.left = 0;
                        sizeleft = ticker1.offsetWidth - bwidth;
                        if (sizeleft > 0)sizeleft += betspa;
                        ticker0.style.left = bwidth + "px";
                        ticker0.innerHTML = '<nobr>' + newsArticles[ikjh] + '</nobr>';
                    }
                    requestAnimationFrame(me.scroll);
                    return;
                } else if (sizeleft > 0) {
                    if (jkkh == 0)
                        ticker0.style.left = parseInt(ticker0.style.left) - bspeed + "px";
                    else
                        ticker1.style.left = parseInt(ticker1.style.left) - bspeed + "px";
                    sizeleft -= bspeed;
                    requestAnimationFrame(me.scroll);
                } else {
                    ticker0.style.left = parseInt(ticker0.style.left) - bspeed + "px";
                    ticker1.style.left = parseInt(ticker1.style.left) - bspeed + "px";
                    requestAnimationFrame(me.scroll);
                }
            }

            this.start = function (startWidth) {
                var qmsg = "&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;";
                tdiv = document.getElementById(tickerDiv);
                if (!tdiv){
                    return;
                }
                tdiv.onclick = function () {
                    window.open(articles[ikjh].link, '_blank');
                };
                tdiv.onmouseover = function () {
                    me.setSpeed(0)
                };
                tdiv.onmouseout = function () {
                    me.setSpeed(1)
                };
                ticker0 = document.getElementById(scrolldiv0);

                ticker1 = document.getElementById(scrolldiv1);
                me.setWidth(startWidth);
                ticker0.style.left = bwidth + "px";
                ticker1.style.left = bwidth + "px";
                initialized = true;
                if (newsArticles.length > 0) {
                    /*tip = Ext.create('Ext.tip.ToolTip', {
                     target:scrolldiv1,
                     html:articles[0].description
                     });*/
                    me.tipText = articles[0].description;

                    ticker1.innerHTML = '<nobr>' + newsArticles[0] + qmsg + '</nobr>';
                    this.scroll();
                }

            }


        }

        var delayedNews = [];
        function processDelayesd() {
            while(delayedNews.length > 0) {
                var n = delayedNews.unshift();
                newsProcessCallback(n.data, n.provider, n.skipTicker, n.onlyTicker);
            }
        }
        function newsProcessCallback(data, provider, skipTicker, onlyTicker) {
            if (me.view) {
                me.view.setLoading(false);
                if (provider) {
                    if (!me.ticker &&  me.view.showTicker) {
                        me.ticker = new Ticker(me.view.modif);
                        me.startTicker(me);
                    }
                    me.addProviderNews(data, provider, skipTicker, onlyTicker);
                } else {
                }
            } else {
                delayedNews.push({ data: data, provider: provider, skipTicker: skipTicker, onlyTicker: onlyTicker});
            }
        }

        me.newsService.process(newsProcessCallback);
        processDelayesd();
        if (me.view.symbol) {
            console.log('me.view.symbol = ' + me.view.symbol);
            me.newsSymbolLoader.loadSymbolNews(me.view.symbol, me.symbolNewsHandler, me)
            me.lookupReference('lookupSymbol').setValue(me.view.symbol);

        } else {
            //  me.view.gridSymbolNews.height = 32;
        }
    },

    getSnapshot:function () {
        var me = this;
        return this.view.getSnapshot(
            {
               symbol: me.view.symbol,
               dynamic: me.dynamic,
               onlySymbolNews: me.view.onlySymbolNews
            }
        );
    },

    symbolNewsHandler: function(data, symbol){
        var me = this;
        if(data.length > 0 && me.view && me.view.symbol == symbol){
                me.view.gridSymbolNews.suspendEvents();
                data.forEach(function(d){
                    me.view.gridSymbolNews.store.add(d);
                })
                me.view.gridSymbolNews.resumeEvents();
        }
        me.view.setLoading(false);

    },

    setSymbolNews:function (symbol) {
            var me = this;
            me.view.symbol = symbol;
            me.view.gridSymbolNews.store.removeAll();
            me.newsSymbolLoader.loadSymbolNews(me.view.symbol, me.symbolNewsHandler, me)
            me.lookupReference('lookupSymbol').setValue(me.view.symbol);
    },

    lookupSymbolHandler:function (combo, record, eOpts) {
        if (record.data){
            var me = this;
            combo.reset();
            me.setSymbolNews(record.data.symbol);
        }
    },
    beforequeryLookupSymbol:function(plan){
        var store = this.lookupReference('lookupSymbol').getStore();
        store.getProxy().setUrl(SETTINGS.loginUrl+'/top/lookup/all');
    },

    setDynamic:function(value, symbol){
        var me = this;
        me.dynamic = value;
        if(!symbol && me.masterSymbol) {
            symbol = me.masterSymbol;
        }

        if (symbol){
            me.setSymbolNews(symbol);
        }
    },
    marketgridRowChange : function(rowObj, id){
        var me = this;
        if (!me.view.up('window') || !me.view.up('window').isVisible()){
            return;
        }
        if (me.dynamic)
            me.setSymbolNews(rowObj.record.Symbol);
        else
            me.masterSymbol = rowObj.record.Symbol;
    },
    onCloseWin: function() {
        var me = this;
        if (me.tickerStartTimer){
            clearTimeout(me.tickerStartTimer)
        }
        var w = me.view.up('window');
        if (w && w.hasListener('activate')){
            w.un('activate', me.onWindowActivate);
        }
        me.newsService.stop();
        me.newsSymbolLoader.stop();
        if (me.view.isWindowed) {
            WINDOWSMNG.un('marketgrid_row_change', me.marketgridRowChange, me);
            WINDOWSMNG.on('portfolio_content_row_change', me.marketgridRowChange, me);
        }

    },

    onWindowActivate:function(){
        var me = this,
            l = me.lookupReference('lookupSymbol');
        if (l){
            l.focus('', 100);
        }
    },
/*
 http://jsfiddle.net/1avsbjvL/4/
 https://developer.mozilla.org/en-US/docs/Web/Events/DOMContentLoaded
 */
   couner:0,
    testAdd : function(){
        var me = this,
            r = _.clone(me.view.gridNews.store.getAt(0).data);
        delete r.id;
        me.counter++;
        r.title = 'Test'+ me.counter;
        r.date  = new Date();
        //me.view.gridNews.store.add(r);
        me.addProviderNews([r], 'provider');
    }
});
//http://jsfiddle.net/7gzRH/289/