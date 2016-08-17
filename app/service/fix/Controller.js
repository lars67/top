Ext.define('top.service.fix.Controller', {
  extend: 'Ext.util.Observable',
  requires: [
    'top.service.fix.OrdersData'
  ],
  sessions : [],
  securities: {},
  securityLoaded: false,
  init:function(){
    var me = this;
    me.securityPromises = [];
    me.fixParser = me.initParser();
    me.orders = Ext.create('top.service.fix.OrdersData');
    SETTINGS.fix.servers.forEach(function(server){
      me.securityPromises.push(me.createSession(server));
    })

    Ext.Deferred.all(me.securityPromises).then ( function() {
      console.log('All Security ready');
      me.orders.load();
      me.securityLoaded = true;
    }, function() {
      console.log('All Security problem');
      me.securityLoaded = true;
    }, function() {
      console.log('In process Security');

    })
  },

  addSession: function(server) {
    var me = this,
        deferred = new  Ext.Deferred();
    me.createSession(server).then(function(fix) {
      if(fix.connected){
        me.orders.reload();
       // me.orders.loadSession(fix);
        deferred.resolve(fix);
      } else {
        deferred.reject('Can\'t connect');
      }
     }, function(err) {
      deferred.reject(err);
    })
    return deferred.promise;
  },

  createSession: function(server) {
    var me = this,
      deferred = new  Ext.Deferred();
    var fix = _.find(me.sessions, function(ses) {
      return ses.sessionName == server.name;
    });
    if (fix) {
      fix.openSession({fixServer: server, parser: me.fixParser});
      console.log('open Session from createSession' +server.name);
      if(!server.active) {
        deferred.resolve(fix);
        //return deferred.promise;
      }
    } else {
      fix =  Ext.create('top.service.FixWSClient', {fixServer: server, parser: me.fixParser});
      if(!server.active) {
        deferred.resolve(fix);
       // return deferred.promise;
      }
      console.log('createSession ' +server.name);
      me.sessions.push(fix);
    }

    me.onSocketconnect =  function () {
      console.log('$$$ send login');
      fix.login(function(){
        console.log('$$$ login callback');
        me.loadSecurity(fix).then( function(){
              deferred.resolve(fix);
            }, function() {
              deferred.reject();
            },
            function() {
              console.log('...');
            })
      })
    }
    me.onSocketdisconnect = function () {
        if(!fix.closing && !fix.logined){
          console.log('socketdisconnect');
          CONTROLLER.showNotification('', 'FIX Server '+ fix.sessionName, 'Error in connection establishment', 5000)
          deferred.reject();
        }

    }
    if (!fix.bindedToSocketEvents) {
      fix.on('socketconnect', me.onSocketconnect);
      fix.on('socketdisconnect', me.onSocketdisconnect);
      fix.bindedToSocketEvents = true;
    }
    return deferred.promise;
  },

  reloadSession: function(server){
    var me = this;
    me.closeSession(server.name);
    return me.addSession(server);
  },

  closeSession:function(sessionName){
    var me = this,
        removedSession = _.findWhere(me.sessions, {
      sessionName: sessionName});
    if (removedSession) {
      removedSession.closing = true;
      me.sessions =_.without(me.sessions, removedSession);
      removedSession.logout();
      me.orders.closeSession( removedSession);
    }
    for( var key in me.securities){
      if (key.indexOf(sessionName+'_')==0){
        delete me.securities[key];
      }
    }
  },

  logoutSession:function(sessionName){
    var me = this,
        logoutSession = _.findWhere(me.sessions, {
          sessionName: sessionName});
    if (logoutSession) {
      console.log(" logoutSession ==> "+sessionName );
      logoutSession.closing = true;
      logoutSession.logout();
      logoutSession.notStarted = true;
      /*if (me.onSocketconnect) {
        logoutSession.un('socketconnect', me.onSocketconnect);
        logoutSession.un('socketdisconnect', me.onSocketdisconnect);
      }*/

      me.orders.closeSession(logoutSession);
    }
    for( var key in me.securities){
      if (key.indexOf(sessionName+'_')==0){
        delete me.securities[key];
      }
    }
  },
  requestSecurity: function (fix, m, defer, notify) {
    var me = this;

    if(notify) {
      CONTROLLER.showNotification('', 'FIX Server '+fix.fixServer.url+ fix.name, 'Start loading security information for ' +m , 3000)
    }
    fix.securityList({'35':'x', '100':m, '263':0,  '559':'4' }).then(function(l){
      var key = fix.getMarketKey(m);
      console.log('securityList set '+key);
      me.securities[key] = l;
      localStorage[CONTROLLER.wsname + '_fix_' + key] = (new Date()).toDateString();
      console.log('security '+CONTROLLER.wsname + '_fix_' +key);
      defer.resolve(key);
    });
  },

  loadSecurity : function(fix){
    var me = this,
        deferreds = [];

    SETTINGS.fix.markets.forEach(function(m){
      var key = fix.getMarketKey(m);
      var def = new Ext.Deferred();
      deferreds.push(def);
      DB.db.listsecurity.get(key).then( function(l) {

        if(l && l.list && l.list.length > 0) {
          me.securities[key] = l.list;
          var fixSecDate = localStorage[CONTROLLER.wsname + '_fix_'+key];
          if (!fixSecDate || ((new Date()).getTime() - (new Date(fixSecDate)).getTime() > 24000*3600)) {
            me.requestSecurity(fix, m, def, !fixSecDate);
          } else {
            def.resolve(l.list);
          }
        } else {
          me.requestSecurity(fix, m, def,true);
        }
      }, function(){
        me.requestSecurity(fix, m, def,true);
      });
    });
    return Ext.Deferred.all(deferreds);
    ///  localStorage[me.wsname + '_fix_security'] = (new Date()).toDateString();
//            CONTROLLER.showNotification(err, 'FIX Server', 'Error in connection establishment', 5000)
  },


  getSecurity:function(symbol, exschane){
    function find(symbol){
      var sec;
      trg = [];
      for (key in me.securities) {
        var trgsec = _.filter(me.securities[key], function (s) {
          return s[55] == symbol;
        })
        var ar = key.split("_"),
            ex = key.split("_").pop();
        trgsec.forEach(function(t){
          t.exchange = ex;
          t.server = ar[0];
        })
        if (trgsec.length > 0){
          trg = trg.concat(trgsec);
        }
      };
      return trg;
    }
    var me = this,
        trg = find(symbol);
    if (trg.length <=0 && symbol.indexOf('.') > 0){
      trg = find(symbol.split(".").shift());
    }
    return trg;
  },


  getSecurityByKey:function(key, symbol) {
    function findSymbol(securities, symbol) {
      return _.find(securities, function(s){
        return s[55] ==  symbol
      });
    }

    var me = this,
        def = new Ext.Deferred();
    if (me.securityLoaded) {
      var s = findSymbol(me.securities[key],  symbol);
      def.resolve(s);
    } else {
      Ext.Deferred.all(me.securityPromises).then(
          function(){
            var s = findSymbol(me.securities[key],  symbol);
            def.resolve(s);
          }, function(){
            var s = findSymbol(me.securities[key],  symbol);
            def.resolve(s);
          }
      )
    }
    return  def.promise;
  },

//url

  getSession:function(sessionObj){
    var me = this,
        fix;
    if (typeof sessionObj === 'string') {
      fix = _.find(me.sessions, function(s) {
        return s.sessionName == sessionObj;
      });
    } else {
      fix = _.find(me.sessions, function (s) {
        var chk = true;
        for (var k in sessionObj) {
          if (sessionObj[k] != s.fixServer[k]) {
            chk = false;
            break;
          }
        }
        return chk;
      })
    }
    return fix;
  },

    getSessionAndSecurity: function (symbol, exchange, sessionName) {
      var sec = null,
          me = this;
      sec = _.filter(me.securities[sessionName + '_' + exchange], function (s) {
        return s[55] == symbol;
      })
      var fix = _.find(me.sessions, function (s) {
        return s.name == sessionName;
      })
      return {session:fix, security:sec}
    },

    findSymbol: function(query, max) {
      var me = this,
          trg = [];
      query = query.toLowerCase();
      for (key in me.securities) {
        var trgsec = _.filter(me.securities[key], function (s) {
          return s[55] != '[N/A]' && s[55].toLowerCase().indexOf(query) >= 0;
        })
        var ar = key.split("_"),
            ex = ar.pop();
        trgsec.forEach(function(t){
          t.exchange = ex;
          t.server = ar[0];
        })
        if (trgsec.length > 0){
          if (max && trgsec.length > max) {
            trgsec.splice(max);
          }
          trg = trg.concat(trgsec);
        }
      };
      return trg;

    },

    getMessageType: function(type){
      var obj = CONTROLLER.serverFiles.fix.messages.message.find(function(m){
          return m._msgtype == type;
      });
      return obj && obj._name ? obj._name : type;
    },
    // how : false  enumValue || value  ,true  enumValue
    getFieldEnumValue: function(fieldTag, value, how) {
      var enumValue = how ? '' : value;
      var obj = CONTROLLER.serverFiles.fix.fields.field.find(function(f){
        return f._number == fieldTag;
      });
      if (obj && obj.value) {
        enumValue = obj.value.find(function(enm) {
          return enm._enum == value;
        });
        if (enumValue) {
          enumValue = enumValue._description;
        }

      }
      return enumValue;
    },

  getSecurityObj:function(serverName, exchange, sec48){
    var me =this;
    return _.find(me.securities[serverName +'_' +exchange], function(item){
       return  item[48] == sec48
    });
  },

  clearLog:function(){
    if (this.sessions.length > 0){
      this.sessions[0].outinMessages = [];
    }

  },
    initParser:function(){
      var fixParser =  function fixParser(fixRules) {
        this.fields = fixRules.fields.field,
            this.fixMessages = fixRules.messages.message,
            this.header = fixRules.header,
            this.trailer = fixRules.trailer,
            this.fixComponents = fixRules.components.component;
        var me = this;

        function findField(fix, k) {
          var f =  _.find(fix.fields ? fix.fields.field :
              Array.isArray(fix.field) ? fix.field :
              typeof fix.field === 'object' ? [fix.field] : fix.field, function(fl){ return fl['_num'] ==k});
          return f;
        }

        function  findComponentChild(c, k){
          var comp = me.fixComponents[c.index];
          return findChild(comp, k)
        }


        function findChild(fix, k, currentItem){
          var inComp, inField = findField(fix, k);
          if (inField) {
            return {fix:inField, type: 'field', parent:currentItem};
          } else {
            var inGroup = fix.group ?
                _.find(Array.isArray(fix.group) ? fix.group : [fix.group], function(g){ return g._num == k})//group key No****
                : null;
            if(inGroup) {
              return {fix:inGroup, type: 'group', parent:currentItem};
            } else {
              if (!fix.component) {
                return null;
              }else if ( Array.isArray(fix.component)){
                fix.component.some(function(c) {
                  inComp = findComponentChild(c, k);
                  return !!inComp;
                });
              } else {
                inComp = findComponentChild(fix.component, k);
              }
              return inComp;

            }
          }
        }

        this.parse = function(keyvals) {
          var me = this,
          //SOH = String.fromCharCode(0),
          //keyvals = smes.split(SOH),
              msgType = _.find(keyvals, function (pair) {
                return pair.split('=').shift() == 35
              });
          msgType = msgType.split("=").pop();
          var mesRule = _.find(me.fixMessages, function (m) {
            return m._msgtype == msgType;
          });
          //root level fields

///keyvals to object
          var topItem = currentItem = {_num: k, field: {35:msgType}, type: '', fix: mesRule, parent: null};

          for (var kv in Object.keys(keyvals)) {

            var kvpair = keyvals[kv].split('=');
            if (kvpair.length == 2) {
              var k = parseInt(kvpair[0], 10);
              if (findField(me.header, k) || findField(me.trailer, k)) {
                topItem.field[k] = kvpair[1];
              } else if (findField(currentItem.fix, k)) {
                if (currentItem.field[k] && currentItem.type =='group'){
                  currentItem.items.push(Object.assign({}, currentItem.field));
                  currentItem.field = {};
                }
                currentItem.field[k] = kvpair[1];
              } else {
                var chld = findChild(currentItem.fix, k, currentItem);
                if (!chld) {
                  if (currentItem.type == 'group') {
                    //гркппазакрылась добавляем
                    //currentItem.items.push(Object.assign({}, currentItem.field));
                    //currentItem.field = {};
                    var preserveCurrentItem = currentItem;
                    currentItem = currentItem.parent;
                    while (currentItem) {
                      chld = findChild(currentItem.fix, k, currentItem)
                      if (chld) {
                        break;
                      }
                      currentItem = currentItem.parent;
                    }
                    if (!chld) {
                      currentItem = preserveCurrentItem;//append unknowm tag to currentItem
                      currentItem.field[k] = kvpair[1];
                    } else {
                      preserveCurrentItem.items.push(Object.assign({}, preserveCurrentItem.field));//finish group
                      preserveCurrentItem.field = {};

                    }
                  } else {
                    currentItem = topItem;
                    currentItem.field[k] = kvpair[1];
                  }
                }


                if(chld) {
                  if(chld.type == 'group'){
                    currentItem.field[k] = [];
                    currentItem = {_num: k, items:currentItem.field[k], field: {}, type: 'group', fix: chld.fix, parent: currentItem};
                  } else {
                    if (currentItem.field[k]) {
                      currentItem.items.push(Object.assign({}, currentItem.field));
                      currentItem.field = {};
                    }
                    currentItem.field[k] = kvpair[1];
                  }
                }
              }
            }
          }
          if (currentItem.type =='group') {
            currentItem.items.push(Object.assign({}, currentItem.field));
          }
          return topItem.field;
        }
      }
      return new fixParser(CONTROLLER.serverFiles.fix);
    }

  })