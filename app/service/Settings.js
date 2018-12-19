Ext.define('top.service.Settings', {

    statics:{
        changed: false
    },
    constructor:function (config) {
        Ext.apply(this, config || {});
        var settings = localStorage['top_settings'];
        if (settings) {
            Ext.apply(this, settings);
        }

        return this;
    },


  serverSettings: function(callback) {
    var me = this;
    me.load(me.dataPath +'/settings.json', true).then(
        function (serverSettings) {
          me.build = serverSettings.build;
          if (location.protocol === 'https:') {
            serverSettings.portfolioServer.wsUriLogin = serverSettings.portfolioServer.wsUriLogin.replace('ws://', 'wss://')
            //console.log('switch login to ',serverSettings.portfolioServer.wsUriLogin);
          }
          Ext.apply(me, serverSettings);
          callback()

        },
        function (error) {
          // Do something on failure.
        });
  },

  init: function(callback) {
        var me = this, settings = {};

        function addUnload(){
                CONTROLLER.on('beforeunload', function (event) {
                    console.log('$$$$$beforeunload saveSettings');
                    me.saveSettings();
                });
        }
        addUnload();


        me.load(me.dataPath +'/settings.json', true).then(
            function (serverSettings) {
                me.build = serverSettings.build;
                Ext.apply(me, serverSettings);
                callback()

            },
            function (error) {
                // Do something on failure.
            });
    },

    loadUserSettings: function(callback, keysForReplace) {
        var me = this;
        me.load(me.appendBuildNumber(me.dataPath +'/settings-user.json')).then(
            function (settings) {
                if (keysForReplace) {
                    var userSettings = (JSON.parse(JSON.stringify(settings)));
                    keysForReplace.forEach(function(key){
                           me[key] =  settings[key];
                           me.userSettings[key] =  userSettings[key];
                    });
                } else {
                    Ext.apply(me, settings);
                    me.userSettings = (JSON.parse(JSON.stringify(settings)));
                }
            },
            function (error) {
                // Do something on failure.
            }).
            always(function () {
                if (!keysForReplace) { //replace only loaded keys
                    var lsettings = localStorage['top_settings_' + user_login];
                  var user_settings = null;
                    try {
                        user_settings = JSON.parse(lsettings);
                    } catch(er){}

                    if (user_settings) {
                        if (user_settings.fix && user_settings.fix.servers) {
                            user_settings.fix.servers.forEach(function (s) {
                                delete s.id
                            });
                        }
                        Ext.iterate(user_settings, function (key, value) {

                            if (me[key]) {
                                Ext.apply(me[key], value);
                            } else {
                                me[key] = value;
                            }

                        });
                        //special chec
                      SETTINGS.transaction.from = new Date();

                      if (!me.portfolio.display.currencyExposure && me.userSettings.portfolio.display.currencyExposure) {
                            me.portfolio.display.currencyExposure = me.userSettings.portfolio.display.currencyExposure;
                        }
                        if (!me.portfolio.display.currencyExposureHeader && me.userSettings.portfolio.display.currencyExposureHeader) {
                            me.portfolio.display.currencyExposureHeader = me.userSettings.portfolio.display.currencyExposureHeader;
                        }
                        if (!me.fix.markets) {
                            me.fix.markets = [].concat(me.userSettings.fix.markets);
                        }
                    } else {
                        top.service.Settings.changed = true;
                    }
                }
                callback();
            });

    },

    appendBuildNumber : function(url) {
        if (url.indexOf("?") > 0) {
            return url + "&topbld="+ this.build;
        } else {
            return url + "?topbld="+ this.build;
        }
    },

    load: function(url, disableCaching){
        var deferred = new Ext.Deferred();
        Ext.Ajax.request({
            url:url,
            method:'GET',
            scope:this, //the scope in which to execute the callbacks
            disableCaching:!!disableCaching,
            success:function (response) {
                var values = Ext.decode(response.responseText);
                deferred.resolve(values);
            },
            failure:function (response, opts) {
                deferred.reject("Error loading Defaults.");
            }

        });
        return deferred.promise;
    },

    save: function(value, name, parent){
        top.service.Settings.changed = true;
        if (parent) {
            SETTINGS[parent][name] = value;
        } else {
            SETTINGS[name] = value;
        }
    },

    saveSettings: function(){
        if (top.service.Settings.changed) {
            var obj = {};
           Ext.iterate(this.userSettings, function(key, value) {
               obj[key] = SETTINGS[key];
           });
            localStorage['top_settings_'+ user_login] = JSON.stringify(obj);
        }
    },
    prepareCSS:function (opts) {
        function getSideCode(c){
            if(!c){
                return '';
            } else {
                return c == 'buy' ? '_1' : '_2';
            }
        }
        if (!opts || opts.fix) {
            SETTINGS.fix.orders.forEach(function(p){
                var s = Ext.String.format('.or_{0}{4} .x-grid-cell {background-color:#{1} !important; color:#{2};font-weight:{3};}',
                    p.tags[0], p.bkg, p.color,  p.bold ? 'bold':'normal', getSideCode(p.side));
                console.log(s);
                Ext.util.CSS.createStyleSheet(s);
            });
            SETTINGS.fix.trades.forEach(function(p){
                var s = Ext.String.format('.tr_{0}{4} .x-grid-cell {background-color:#{1} !important; color:#{2};font-weight:{3};}',
                    p.tags[0], p.bkg, p.color,  p.bold ? 'bold':'normal', getSideCode(p.side));
                console.log(s);
                Ext.util.CSS.createStyleSheet(s);
            });
        }
    },


});
