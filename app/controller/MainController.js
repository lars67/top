Ext.define('top.controller.MainController', {
    extend: 'Ext.app.Controller',
    requires: [
        'Ext.data.Session',
        'Ext.util.Cookies',
        'top.service.DB',
        'top.service.Login',
        'top.service.Settings',
        'top.service.Strings',
        'top.tools.WindowsMng',
        'top.view.login.Login',
        'top.view.main.Main',
        'top.service.Cache',
        'top.ux.window.Notification',
        'top.service.SymbolSector',
        'top.service.fix.Controller',
        'top.service.PSService',
        'top.service.IEXDeepBook',
        'top.service.IEXCompanyService'

],

    config: {
        listen:{
            controller: {
                '*': {
                    login: 'onLogin',
                }


            }
        },
        refs: [{
            ref: 'login',
            selector: 'login'
        }]
    },
    iexToken: 'pk_74f7dc2db202474f85b0150b77043706',
    getIEXUrl: function(endpoint, query){
      var isIEX2 = window.loginOptions['IEX Premium'] === 'Yes';
      return isIEX2 ?  Ext.String.format('https://cloud.iexapis.com/beta/{0}?token=pk_74f7dc2db202474f85b0150b77043706&{1}', endpoint, query ) :
          Ext.String.format('https://api.iextrading.com/1.0/{0}?{1}', endpoint, query )

    }, 
  getIEXSSEUrl: function(endpoint, query){
    var isIEX2 = window.loginOptions['IEX Premium'] === 'Yes';
    var url = isIEX2 ? //'https://localhost:5065/quotes?symbols={1}':
                       'https://top.softcapital.com:5065/quotes?symbols={1}':// https://cloud-sse.iexapis.com/beta/{0}?symbols={1}&token=pk_74f7dc2db202474f85b0150b77043706' :
                       'https://apisse-tops.iextrading.com/1.0/{0}?symbols={1}';

    return Ext.String.format(url, endpoint, query)
  },

onLaunch: function () {
      if (!Array.prototype.find) {
        Object.defineProperty(Array.prototype, 'find', {
          value: function (predicate) {

            if (this == null) {
              throw new TypeError('this is null or not defined');
            }

            var obj = Object(this);
            var len = obj.length >>> 0;

            if (typeof predicate !== 'function') {
              throw new TypeError('predicate must be a function');
            }

            var thisArg = arguments[1];

            var index = 0;

            while (index < len) {
              var iValue = obj[index];
              if (predicate.call(thisArg, iValue, index, obj)) {
                return iValue;
              }
              index++;
            }

            return undefined;
          }
        });
      }
      if (typeof Object.assign != 'function') {
        Object.assign = function(target, varArgs) { // .length of function is 2
          'use strict';
          if (target == null) { // TypeError if undefined or null
            throw new TypeError('Cannot convert undefined or null to object');
          }

          var to = Object(target);

          for (var index = 1; index < arguments.length; index++) {
            var nextSource = arguments[index];

            if (nextSource != null) { // Skip over if undefined or null
              for (var nextKey in nextSource) {
                // Avoid bugs when hasOwnProperty is shadowed
                if (Object.prototype.hasOwnProperty.call(nextSource, nextKey)) {
                  to[nextKey] = nextSource[nextKey];
                }
              }
            }
          }
          return to;
        };
      }

    },

    showView : function(cls) {
        var viewport = Ext.ComponentQuery.query('viewport')[0];
        viewport.removeAll();

        var view = Ext.create(cls);//'Radarlite.view.main.Main');
        viewport.add(view);

        var loadingParent = Ext.get('loading-parent');
        if (loadingParent){
            loadingParent.fadeOut({callback: function(){
                loadingParent.destroy();
            }});
        }
    },

    openDB: function (callback) {
        var me = this;
         window.DB = Ext.create('top.service.DB', {
            callback: function (needReBuild) {
                if (needReBuild  || (SETTINGS.clearDB && localStorage['clearTOPDBbuild'] != SETTINGS.build)) {
                    localStorage['clearTOPDBbuild'] = SETTINGS.build;
                    console.log('clearTOP DB for '+SETTINGS.build);
                    DB.deleteDB().then(function(){
                            me.openDB();
                    })
                } else {

                    me.serverFiles = Ext.create('top.service.ServerFiles');
                    console.log('me.serverFiles.fillDB');
                    me.serverFiles.fillDB();

                    me.serverFiles.on('filled', function(){
                        console.log('me.serverFiles.fillDB filled me.loginStarted='+me.loginStarted);
                        if (!!me.controlInitialized) {
                           ////$$$$ window.user_login ='notApp'; //not app
                            SETTINGS.loadUserSettings(function() {
                                me.fix = Ext.create('top.service.fix.Controller');
                                me.fix.init();
                                WINDOWSMNG = me.windowsMng = Ext.create('top.tools.WindowsMng', {wsname: me.wsname});


                              callback && callback();

                            });
                        } else {
                            if (!me.loginStarted && !!window.user_login){
                                me.wsname = 'top_' + window.user_login;
                                me.onLogin("OK");
                                me.loginStarted = true;
                            }
                        }

                    });
                    top.service.SymbolSector.load();
                    me.cache =  Ext.create('top.service.Cache');


                }

            }
        });
    },

    init: function(application) {
      var me = this;
      //have parameter ticket = so it confirmation
      var ticket = Ext.urlDecode(location.search.substring(1))['ticket'];
      //console.log('$$$Main init()', ticket);
      if (ticket) {
        SETTINGS = Ext.create('top.service.Settings', { dataPath: me.dataPath || 'data'});
        SETTINGS.serverSettings(function(){
          var psService = Ext.create('top.service.PSService');
          psService.confirmation(ticket, function (isOk, msg) {
          Ext.Msg.alert('Registration', isOk ? 'Your account successfully added' : msg);
          me.initAll(application);
          });
        });
      } else {
        me.initAll(application);
      }
    },

    initAll: function(application) {
      var isNotApp = !!this.controlInitialized;
      if (isNotApp) {
        this.loginObj = this.loginObj || {login: 'test9', pwd: 'test9'};
        var isNotAppSettings = {user:this.loginObj.login, pwd:this.loginObj.pwd, resourcePath: '/portfolios/top', dataPath:'/portfolios/top/data'}
        if ( location.hostname === 'localhost') {
          isNotAppSettings.resourcePath = '/top';
          isNotAppSettings.dataPath = '/top/data';
        }
        //var isNotAppSettings = {user:'Lars', pwd:'test45', resourcePath: '/portfolios/top', dataPath:'/portfolios/top/data'}
      }

      var me = this, session = this.session = new Ext.data.Session();
           // var user_name = decodeURI(Ext.util.Cookies.get("user_name"));
           //var user_login = decodeURI(Ext.util.Cookies.get("user_login"));
           // var user_pwd = decodeURI(Ext.util.Cookies.get("user_pwd"));
            var token = localStorage.getItem('user-token');

            var defPath = window.location.pathname.slice(0, -1);
            me.isNotApp = isNotApp;
                if (isNotApp) {
                    me.dataPath = me.dataPath || isNotAppSettings.dataPath || 'data';
                    window.user_login = isNotAppSettings.user;
                    window.user_name = isNotAppSettings.user;
                    window.user_pwd = isNotAppSettings.pwd;
                    me.resourcePath = isNotAppSettings.resourcePath;
                } else {
                    me.dataPath = me.dataPath || 'data';

                }

        me.resourcePath = me.resourcePath || defPath;
        me.wsname = 'top_' + window.user_login || 'noname';
        SETTINGS = Ext.create('top.service.Settings', {wsname: me.wsname, dataPath: me.dataPath});

        Ext.StoreManager.add('top.store.YahooLookupStore', Ext.create('top.store.YahooLookupStore'));
        window.YAHOO = {util:{ScriptNodeDataSource:{}}};
        //YAHOO.util.ScriptNodeDataSource.callbacks
        window.YAHOO.util.ScriptNodeDataSource['callbacks'] = function(){
            var store = Ext.getStore('top.store.YahooLookupStore');
            if (Ext.data.JsonP['callback' +(store.recCount+1)]) {
                Ext.data.JsonP['callback' + (store.recCount + 1)].apply(this, arguments);
            }
        };
        window.CONTROLLER = me;
        loadSettings();
        me.iexBook = Ext.create('top.service.IEXDeepBook');
        function loadSettings() {
            SETTINGS.init(function () {
                STRINGS = me.strings = Ext.create('top.service.Strings', {
                    wsname: me.wsname, callback: function () {
                        if (isNotApp) {
                          var psService = Ext.create('top.service.PSService');
                          var loginObj = {
                            login: window.user_login,
                            pwd: window.user_pwd,
                            SERVER_TYPE: 'W'
                          }
                          psService.init(function (isOk, msg) {
                                if (isOk) {
                                  CONTROLLER.setPSService(psService);
                                  window.user_country = window.user_country || 'United States';
                                  me.openDB(function(){
                                    me.controlInitialized(); //not app
                                  })
                                } else {
                                  me.controlInitialized(msg);
                                }
                              }, loginObj);
                        } else {
                            me.loginService = Ext.create('top.service.Login', {url: SETTINGS.loginUrl});
                            if (!token ){
                                me.showView('top.view.login.Login');
                            } else {
                                me.loginService.logined(token).then(
                                    function (result) {
                                        //console.log("logined as -> " + result.user);
                                        window.user_name = window.user_login = result.user;
                                        window.user_pwd =  result.pwd  ;
                                       // window.user_country = result.country;
                                        me.wsname = 'top_' + result.user;                                        
					                    me.openDB();
                                    },
                                    function (error) {
                                        // Do something on failure.
                                        me.showView('top.view.login.Login');
                                    });
                            }
                        }


                  }
                })
            })

        }

    },



    showView : function(cls) {
        var viewport = Ext.ComponentQuery.query('viewport')[0];
        viewport.removeAll();

        var view = Ext.create(cls);
        viewport.add(view);

        var loadingParent = Ext.get('loading-parent');
        if (loadingParent){
            loadingParent.fadeOut({callback: function(){
                loadingParent.destroy();
            }});
        }
    },

    onLogin : function(res) {
        var me = this;
        if (me.loginStarted) {
            return;
        }


        SETTINGS.loadUserSettings(function() {

            me.fix = Ext.create('top.service.fix.Controller');
            me.fix.init();
            WINDOWSMNG = me.windowsMng = Ext.create('top.tools.WindowsMng', {wsname: me.wsname});
            me.showView('top.view.main.Main');
          DB.getParam("portfolio").then(function (doc) {
            if (doc) Ext.merge(SETTINGS.portfolio, doc.value);
          });
          me.defaultPortfolioObserver  = Ext.create('top.service.DefaultPortfolioObserver');


        });
    },
       /* function loadGroup() {
            var gr = underlyingsGroups[groupInd];
            WINDOWSMNG.serverService.sendCommand("LOAD_UNDERLYING_GROUP_CONTENT", {GroupId:gr.PKid},
                {decode:true, one:true, handler: function(ar){
                    Ext.each(ar, function(a, index) {
                        undf.push(a.UnderlyingId);
                    });
                    groupInd++;
                    if (groupInd < underlyingsGroups.length) {
                        setTimeout(function(){
                            loadGroup();
                        }, 10);
                    } else {
                        var rez =  _.reject(me.dataHolder.underlyings, function(u) {
                            return undf.indexOf(u.PKid) < 0;
                        });
                        me.dataHolder.underlyings = rez;
                    }

                }
                });

        }

        function filterByAllowedGroups(allowedGroups) {
            //need filter by underlying
            WINDOWSMNG.serverService.sendCommand("LOAD_UNDERLYING_GROUPS", null,
                {decode:true, one:true, handler: function(data){
                    underlyingsGroups =  _.filter(data, function(g){
                        return allowedGroups.indexOf(g.FullName) >=0  || allowedGroups.indexOf(g.PKid) >= 0;
                    })
                    groupInd = 0;
                    loadGroup()

                }
                });

        }*/




    onOrderResult : function(data) {
        var txt= data.isDelete ? 'canceled' : 'sent',
            ctx = data.result ? 'Order was ' + txt + ' successfully ' : data.msg;
        if (!data.srcImg){
            data.srcImg = '<image src="resources/images/camerontec140x40.png" style="display:block;margin:auto;"/>';
        }
        this.showNotification(data, data.isNew? 'New order' : 'Update' ,"<div>" + data.srcImg + "<br>" + ctx + "</div>");
    },


    showNotification:function(o, t,ctx, delay){
       return  Ext.create('top.ux.window.Notification', {
            title: t,
            position: 'br',
            iconCls: 'ux-notification-icon-information',
            autoCloseDelay: delay || 3500,
            paddingY : 30,
            spacing: 30,
	        width: 200,
            html: ctx,
            listeners: {
                'beforerender': function(){
                    /*if (WINDOWSMNG.soundConfirmation) {
                     var sound = document.getElementById('rlBeep');
                     sound.currentTime = 0;
                     sound.play();
                     }*/
                }
            }
        }).show();

    },

    showNotificationDlg:function(t, items){
        return Ext.create('top.ux.window.Notification', {
            title: t,
            position: 'br',
            iconCls: 'ux-notification-icon-information',
            autoCloseDelay: 5000000,
            paddingY : 30,
            spacing: 30,
            width: 230,
            items: items,
            listeners: {
                'beforerender': function(){
                    /*if (WINDOWSMNG.soundConfirmation) {
                     var sound = document.getElementById('rlBeep');
                     sound.currentTime = 0;
                     sound.play();
                     }*/
                }
            }
        }).show();

    },


    setPSService: function(psService){
      this.psService = psService;
    },
     getPSService: function(callback) {
      var me = this;

     /* if (!me.psService && SETTINGS.portfolioServer) {
          me.psService = Ext.create('top.service.PSService');
          me.psService.init(callback || function(){});
      }*/
      if (callback) {
        callback(me.psService)
      }
      return me.psService;
    },

    getPSObserver: function() {
      if (!this.psObserver) {
        this.psObserver = Ext.create('top.service.PSObserver');
      }
      return this.psObserver;
    },


    getIEXCompanyService:function() {
        var me= this;
        if (!me.iexCompanyService) {
            me.iexCompanyService = Ext.create('top.service.IEXCompanyService');
        }
        return me.iexCompanyService;
    },

    reloginPSService: function(loginObj) {
        var me= this;
        if (!me.psService && SETTINGS.portfolioServer) {
            me.psService = Ext.create('top.service.PSService');
            me.psService.init(function(){}, loginObj);
        } else {
            me.reloginPSService(function(){}, loginObj);
        }
        return me.psService;
    },
    alert: function(title, xml) {
        if (typeof xml === 'string') {
            var cmd = $(xml),
                status = cmd.attr("status"),
                msg = cmd.attr("msg");
            if (status !== "0") {
                Ext.MessageBox.alert(title, msg);
            }
            return status === "0";

        } else {
            return true;
        }
    }




});


//https://fiddle.sencha.com/#view/editor&fiddle/2oi8