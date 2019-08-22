Ext.define('top.service.News', {
    requires: [
        'top.tools.YQLRequest',
        'top.service.SSENewsSubscriber'
    ],
    statics:{
        providerFields: ['Active', 'Symbol', 'FullName', 'CountryName', 'NewsSource']
    },

    constructor:function (config) {
        var me = this;
        me.firstReading = true;
        me.providers = [];
        me.providersInited = false;
        me.isStopped = false;
        me.afterProvidersInitedFunctions = [];
          //symbolNews:[],
        me.symbolLoaders = [];
        me.history = [];
        me.paused = false;
        Ext.apply(this, config || {});
        me.loadedFromDB = {};
        DB.getParam('newsProviders').then(function(p){
            me.providers = p.value;
            if(me.actualProviders && me.actualProviders.length > 0){
                if (typeof(me.actualProviders[0]) === "string") {
                    Ext.each(me.providers, function (p) {
                        p.Active = me.actualProviders.indexOf(p.Symbol) >= 0;
                    });
                } else {
                    me.providers = me.actualProviders;
                    Ext.each(me.providers, function (p) {
                        p.Active = true;
                        me.loadedFromDB[p.Symbol] = 1;
                    });
                }

            }


            me.afterProvidersInited();
        })['catch'](function(err) {
            console.log (err);
        });
        return me;
    },

    afterProvidersInited: function(){
        var me = this;

        function _afterProvidersInited(){
          me.providersInited = true;
          me.afterProvidersInitedFunctions[0].call(me);
        }

        var activeProviders = _.filter(me.providers, function(p){
           return p.Active;
        });
        if (activeProviders.length <=0 && window.user_country) {
            activeProviders = _.filter(me.providers, function(p){
                var rez = p.CountryName ===  window.user_country;
                if (rez) {
                    p.Active = true;

                }
                return rez;
            });
        }
        activeProviders = _.map(activeProviders, function(p){
           return p.Symbol;
        });

        console.log('$$$$$activeProviders='+activeProviders.join());
        if (activeProviders.length > 0) {
            DB.db.news
                .where("provider")
                .anyOf(activeProviders)
                .and(function (p) {
                    return !p.readed;
                })
                .reverse()
                .sortBy("date", function (ar) {
                    me.lastNews = [];
                     me.guids =[];
                    //delete oldest news
                    var today = new Date(),
                        d = today.getDate();
                    for (var j = ar.length - 1; j >= 20; j--) {
                        var datej = new Date(ar[j].pubDate);
                        if (datej && (today.getTime() - datej.getTime()) < 900000) {
                            me.lastNews.push(ar[j]);
                            me.guids.push(ar[j].link)
                        }
                        if (!datej || datej.getDate() != d) {
                            DB.deleteData('news', ar[j].link);
                        }
                    }

                    _afterProvidersInited();
                })
        } else {
            _afterProvidersInited();
        }


    },


    loadProxyNews:function(url, callback){
        var xhr = new XMLHttpRequest();
        if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
        //k.withCredentials = true;
        xhr.timeout = 5000;
        xhr.open('GET', SETTINGS.newsUrl+'?q='+encodeURI(url),  true);
        xhr.ontimeout = function () {
            callback([]);
        };
        xhr.onload = function (req) {
            var ar = JSON.parse(req.currentTarget.response);
            callback(Array.isArray(ar) ? ar : []);
            callback(ar);

        };
        xhr.onerror = function () {
            callback([]);
        };

        xhr.send();

    },



    loadIEXNews:function(symbol, callback){
        var me = this;
        if (CONTROLLER.isIEXPremium()){
            if (!me.iexSubscriber) {
                me.iexSubscriber  = Ext.create('top.service.SSENewsSubscriber', {endPoint:'news',callback:function(ar){
                     console.log('/NEEEEEEEEEEEEEEEEEEEEWS', ar);
                     if (ar && !Array.isArray(ar)) {
                         ar = [ar];
                     }
                    ar = ar.map(function(n){
                        return {
                            title:n.headline,
                            link:n.url,
                            description: n.summary,
                            pubDate: n.datetime
                        }
                    });
                    callback(Array.isArray(ar) ? ar : []);
                }});
            }
            me.iexSubscriber.update(symbol);
        } else {
            var xhr = new XMLHttpRequest();
            if (!('withCredentials' in xhr)) xhr = new XDomainRequest(); // fix IE8/9
            //k.withCredentials = true;
            xhr.timeout = 5000;
            xhr.ontimeout = function () {
                callback([]);
            };
            // xhr.open('GET', 'https://api.iextrading.com/1.0/stock/'+encodeURI(symbol)+'/news'
            xhr.open('GET', CONTROLLER.getIEXUrl('stock/' + encodeURI(symbol) + '/news','')
                , true);
            xhr.onload = function (req) {
                var ar = JSON.parse(req.currentTarget.response);
                ar = ar.map(function(n){
                    return {
                        title:n.headline,
                        link:n.url,
                        description: n.summary,
                        pubDate: n.datetime
                    }
                });
                callback(Array.isArray(ar) ? ar : []);
                //callback(ar);

            }
            xhr.onerror = function () {
                callback([]);
            };

            xhr.send();

        }

    },


    /*
    load provider (p.url) news
     callback(news) - return data
     */
    timerid:0,
    guids:[],

    loadProviderNews : function(p, callback) {
       var me = this, added = false;

        function newsLoader(url, callback) {

  //      select title, link,description, pubDate, guid from rss where url='http://www.telegraph.co.uk/news/uknews/rss'
        me.loadProxyNews(url, function(data, reqUrl) {
                    callback(data, reqUrl);
        });
    }

    function addNewsRec(dataj, newNews, append){
        var dateField = dataj.hasOwnProperty('pubDate') ? 'pubDate' : 'created';
        var dnews = new Date(dataj[dateField]), today = new Date();
        if (dnews && dnews.getDate() == today.getDate() && me.guids.indexOf(dataj.link) < 0){
                dataj.date = new Date(dataj[dateField]);//new Date(dataj.pubDate);
                dataj.provider = p.Symbol;
                dataj.country = p.CountryName;
                dataj.readed = false;
                newNews.push(dataj);
                me.guids.push(dataj.link);
                saveInDB(dataj);
                added = true;
        }

    }


    function addToGridNews(data) {
        var newNews = [];
        for (var j = 0; j < data.length; j++) {
            addNewsRec(data[j], newNews, true);
        }
       // addToHistory(p, data, newNews)
        callback(newNews);
    }

        function saveInDB(data){
            DB.setData('news',data).then(
                    function(rez){
                        console.log('saveInDB + '+ data.link);
                    },
                    function(err){
                        console.log('saveInDB - '+ data.link + ' ' + err);
                    }
                );

        }


        newsLoader(p.NewsSource, function(data) {
            if (!me.isStopped) {
              var appendNews = [];
              _.each(data, function (n) {
                if (me.guids.indexOf(n.link) < 0) {
                  appendNews.push(n);
                }
              });
              data = appendNews;
              addToGridNews(data);
            }
        });


    },


  process:function(callback) {
      var me = this, ind = -1, firstReadingChanged = false;

      function getNextProvider(callbackProvider) {
          if (me.processTimerId) {
            return;
          }
          var isEmpty = false, indBefore = ind;
          do {
              ind++;
              if (ind >= me.providers.length) {
                me.processTimerId = Ext.defer(function () {
                  me.processTimerId = 0;
                  ind = 0;
                  if (me.firstReading){
                      me.firstReading = false;
                      firstReadingChanged = true;
                  }
                  getNextProvider(callbackProvider);
                }, 30000)
                return;
              }
              if (ind == indBefore) {
                  isEmpty = true;
                  break;
              }
              if (indBefore < 0){
                  indBefore = 0;
              }

            } while (!me.providers[ind].Active )
          if (isEmpty) {
              if (firstReadingChanged){
                  firstReadingChanged = false;
                  callback([]);
              }

              me.processTimerId = Ext.defer(function () {
                  console.log('------------empty list of providers');
                  getNextProvider(callbackProvider);
              }, 30000)
          } else {
              callbackProvider(me.providers[ind]);
          }
      }
/*
 Active: true
 CountryName: "Germany"
 FullName: "#sat"
 NewsSource: "http://www.3sat.de/rss/article.xml"
 Region: "Europe"
 Symbol: "3Sat"
 */
      function processProvider(p) {
          console.log(' processProvider ' + p.Symbol + ' ' + me.firstReading);

          function next(){
                 getNextProvider(function (p) {
                  processProvider(p);
                })
          }

          if (me.lastNews && me.lastNews.length > 0) {
            callback(me.lastNews, p.Symbol, true, true);
            me.lastNews = [];
          }
          if (!me.loadedFromDB[p.Symbol]) {

                  var news = [], allNews = [], todayDate = (new Date()).getDate();
                  me.loadedFromDB[p.Symbol] = 1;
                  DB.db.news.where("provider").equalsIgnoreCase(p.Symbol).each(
                      function (rec) {
                          var dnews = new Date(rec.pubDate || rec.date);
                          if (dnews && dnews.getDate() === todayDate) {
                            me.guids.push(rec.link);
                            news.push(rec);
                          }
                          allNews.push(rec);

                      }
                  ).then(function () {
                          if (!me.isStopped) {
                              if (allNews.length === 0) {
                                  me.loadProviderNews(p, function (data) {
                                      if (!me.isStopped) {
                                          callback(data, p.Symbol, true);
                                      }
                                      next();
                                  });
                              } else {
                                  if (news.length === 0) {
                                      news = allNews;
                                      me.guids = news.map( function(n) {  return n.link} );
                                  }
                                  callback(news, p.Symbol, true);
                                  next();
                              }
                          }
                      })
              } else {
                      if (p.Active ) {
                          me.loadProviderNews(p, function (data) {
                               if (!me.isStopped) {
                                  callback(data, p.Symbol);
                              }
                              next();
                          });
                      } else {
                          next();
                      }

              }
          }


      if (me.providersInited) {
          getNextProvider(function(p){
              processProvider(p);
          })

      } else {
          me.afterProvidersInitedFunctions.push(
              function () {
                  getNextProvider(function(p){
                      processProvider(p);
                  })
              }
          )
      }

  },

    getProviderNewsFromDB : function (p, callback){
        var news = [], me = this, todayDate = (new Date()).getDate();
        me.loadedFromDB[p.Symbol] = 1;
        DB.db.news.where("provider").equalsIgnoreCase(p.Symbol).each(
            function (rec) {
                console.log("getProviderNews %j", rec);
                var dnews = new Date(rec.pubDate || rec.date);
                if (dnews && dnews.getDate() === todayDate) {
                  me.guids.push(rec.link);
                  news.push(rec);
                }
            }).then(function(){
                callback(news, p.Symbol);
                me.loadProviderNews(p, function (data) {
                    if (!me.isStopped) {
                        callback(data, p.Symbol);
                    }
                });
            })
    },

    applyProviders: function(added, removed, removeLinks){
        var me = this;

        Ext.each(added, function(addedProvider, ind){
            var trg = _.find(me.providers, function(p){
                return p.NewsSource == addedProvider.NewsSource;
            });
            if(trg) {
                trg.Active = true;
            }
            //delete addedProvider.checked;
           // DB.setParam('news')
        });
        Ext.each(removed, function(removedProvider, ind){
            var trg = _.find(me.providers, function(p){
                return p.NewsSource == removedProvider.NewsSource
            });
            if(trg) {
                trg.Active = false;
                delete me.loadedFromDB[trg.Symbol]

            }
            Ext.each(removeLinks, function(l, i){
                var lind = me.guids.indexOf(l);
                if (lind >= 0){
                    me.guids.splice(lind, 1);
                }
            });

        });

        DB.setParam('newsProviders', me.providers).then(function(p){

        })['catch'](function(err) {
            console.log ('setParam newsProviders '+err);
        } );
        //

    },

    processingSymbolNews: function(mailScope){
        var me = this;
        this.symbolNews = [],

        this.stop = function() {
            if (me.processSymbolTimerId) {
                clearTimeout(me.processSymbolTimerId)
                me.processSymbolTimerId = 0;
            }
        }

        this.loadSymbolNews = function(symbol, callback, scope) {
            console.log('loadSymbolNews symbol='+symbol);
            if (me.processSymbolTimerId) {
                clearTimeout(me.processSymbolTimerId)
            }
            me.currentSymbol = symbol;
            me.symbolNews = [];
            DB.db.symbolnews.get(symbol).
                then(function (news) {
                    console.log('!!!');
                    me.symbolNews = news ? (news.value || []) : [];
                    if (me.symbolNews.length > 15) {
                        me.symbolNews.sort(function (a, b) {
                            return a.date.getTime() - b.date.getTime();
                        });
                        me.symbolNews.splice(10, me.symbolNews.length - 10);
                    }
                    ;
                    callback.call(scope, me.symbolNews, me.currentSymbol);
                    processSymbolNews();

                })['catch'](function (err) {
                console.log(err);
                processSymbolNews();
            });

            function loadNews(callback) {

                mailScope.loadIEXNews( me.currentSymbol, function (data, reqUrl) {
                    var newArticles = [];
                    Ext.each(data, function (article, i) {
                        var n = _.find(me.symbolNews, function (a) {
                            return a.link == article.link;
                        });
                        if (!n) {
                            article.date = new Date(article.pubDate);//new Date(dataj.pubDate);
                            article.provider = 'IEX';
                            //dataj.country = p.CountryName;
                            article.readed = false;

                            newArticles.push(article);
                        }
                    });
                    callback(newArticles);
                });
            }

            function processSymbolNews() {
                if (!me.isStopped) {

                    loadNews(function (newArticles) {
                        me.processSymbolTimerId = 0;
                        if (newArticles.length > 0) {
                            me.symbolNews.push.apply(me.symbolNews, newArticles);

                            callback.call(scope, newArticles, me.currentSymbol);

                            DB.db.symbolnews.put({
                                symbol: me.currentSymbol,
                                value: me.symbolNews
                            })['catch'](function (err) {
                                console.log(err);

                            });
                        }
                        if (!CONTROLLER.isIEXPremium()){
                            me.processSymbolTimerId = Ext.defer(function () {
                                processSymbolNews();
                            }, 30000);
                        }
                    });
                }
            }
        }
    },



    initLoaderSymbolNews: function() {
        var me = this;
        return new me.processingSymbolNews(me);
    },

    findProvider: function(provider) {
        var me = this, srcObj = provider.data || provider,
            trg = _.find(me.providers, function(p){
            return p.NewsSource == srcObj.NewsSource;
        });
        return trg;
    },

    deleteProvider: function(providerObj, removeLinks){ //providerObj: - tree item  { Symbol: , NewsSource:}
            var me = this,
                trg = me.findProvider(providerObj instanceof Array ? providerObj[0] : providerObj);
            if(trg) {
                trg.Active = false;
                me.providers.splice(me.providers.indexOf(trg), 1);
                DB.setParam('newsProviders', me.providers);
            }
            Ext.each(removeLinks, function(l, i){
                var lind = me.guids.indexOf(l);
                if (lind >= 0){
                    me.guids.splice(lind, 1);
                    DB.deleteData('news', l);
                }
            });
    },

    addProvider: function(providerObj, lastProviderObj){
        var me = this, trg, err = '';
        if (lastProviderObj){
            trg = me.findProvider(lastProviderObj);
            if(trg) {
               /* var trgNew = me.findProvider(providerObj);
                if (trgNew && trg.NewsSource == trgNew.NewsSource) {
                    err = STRINGS.get('providerExist');
                } else {*/
                    Ext.each(top.service.News.providerFields, function(nm){
                        trg[nm] = providerObj[nm];
                    })
                    DB.setParam('newsProviders', me.providers);
              //  }
            }
        } else {
            trg = me.findProvider(providerObj);
            if (!trg) {
                me.providers.push(providerObj);
                DB.setParam('newsProviders', me.providers);
            } else {
                err = STRINGS.get('providerExist');
            }
        }
        return err;
    },

    stop:function(){
        if (me.processTimerId) {
            clearTimeout(me.processTimerId)
        }
        //if (me.processSymbolTimerId) {
        //   clearTimeout(me.processSymbolTimerId)
        //}
        this.isStopped = true;
    }

});
