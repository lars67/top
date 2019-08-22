Ext.define('top.service.fix.Controller', {
  extend: 'Ext.util.Observable',
  requires: [
    'top.service.fix.OrdersData'
  ],
  sessions: [],
  securities: {},
  securityLoaded: false,
  waitingSecurity: [],


  init: function () {
    var me = this;
    me.securityPromises = [];
    me.fixParser = me.initParser();
    me.orders = Ext.create('top.service.fix.OrdersData');
    SETTINGS.fix.servers.forEach(function (server) {
      me.securityPromises.push(me.createSession(server));
    })

    Ext.Deferred.all(me.securityPromises).then ( function () {
      console.log('All Security ready');
    }, function () {
      console.log('All Security problem');
    }).always(function () {
      console.log('In process Security');
      me.securityLoaded = Object.keys(me.securities).length > 0//true;//in any case
      me.orders.load();
      me.waitingSecurity.forEach(function(p){
        p(me.securities);
      });
    })
  },

  addSession: function (server) {
    var me = this;
       // deferred = new  Ext.Deferred();
    return me.createSession(server)


  },

  createSession: function (server) {
    var me = this,
        defr = new  Ext.Deferred();
    var fix = _.find(me.sessions, function (ses) {
      return ses.sessionName === server.name;
    });
      me.onSocketconnect = function () {
          fix.login(function (rez) {
              if (!rez) {
                  CONTROLLER.showNotification('', 'FIX Server ' + fix.sessionName, 'Error in connection establishment', 5000)
                  defr.reject();
              } else {
                  me.loadSecurity(fix).then(function () {
                        me.securityLoaded = Object.keys(me.securities).length > 0//true;//in any case
                        me.orders.reload();
                        console.log('session_ready +!!!!!!!!!!!createSession ' +server.name);

                        me.fireEvent('session_ready',fix.sessionName)
                        defr.resolve(fix);
                      }, function () {
                          defr.reject();
                      },
                      function () {
                          console.log('...');
                      })
              }
          })
      }

      me.onSocketdisconnect = function () {
          if(!fix.closing && !fix.logined) {
              console.log('socketdisconnect');
              CONTROLLER.showNotification('', 'FIX Server '+ fix.sessionName, 'Error in connection establishment', 5000)
              defr.reject();
          } else {
            me.fireEvent('session_closed', fix.sessionName);
          }

      }

      if (fix) {
        console.log('fix.openSession start');
        fix.openSession({fixServer: server, parser: me.fixParser});
        console.log('open Session from createSession' +server.name);
        if (!server.active) {
          defr.resolve(fix);
        }
      } else {
        console.log('create top.service.FixWSClient', server.name);

        fix =  Ext.create('top.service.FixWSClient', {fixServer: server, parser: me.fixParser});
        if (!fix.bindedToSocketEvents) {
              fix.on('socketconnect', me.onSocketconnect);
              fix.on('socketdisconnect', me.onSocketdisconnect);
              fix.bindedToSocketEvents = true;
        }

          if (!server.active) {
          defr.resolve(fix);
        }
        me.fireEvent('session_ready',server.name)
        console.log('session_ready !!!!!!!!!!!createSession ' +server.name);
        me.sessions.push(fix);
    }

    return defr.promise;
  },

  reloadSession: function (server) {
    var me = this;
    me.closeSession(server.name);
    return me.addSession(server);
  },

  closeSession:function (sessionName) {
    var me = this,
        removedSession = _.findWhere(me.sessions, {
          sessionName: sessionName});
    if (removedSession) {
      removedSession.closing = true;
      me.sessions = _.without(me.sessions, removedSession);
      removedSession.logout();
      me.orders.closeSession( removedSession);
    }
    for( var key in me.securities) {
      if (key.indexOf(sessionName + '_') === 0) {
        delete me.securities[key];
      }
    }
  },
  closeAll:function() {
    var me = this;
    me.sessions.forEach(function(session){
      if (session.connected) {
        me.logoutSession(session.sessionName);
        session && session.close();
      }

    })
  },
  logoutSession:function (sessionName) {
    var me = this, logoutSession, needClose  = [], allClose = false;
    if (sessionName) {
      logoutSession = _.findWhere(me.sessions, {
        sessionName: sessionName
      });
      if (logoutSession) {
        needClose.push(logoutSession)
      }
    } else {
      needClose = me.sessions;
      allClose = true;
    }
    while(needClose.length) {
      logoutSession = needClose.pop();
      console.log(" logoutSession ==> " + logoutSession.sessionName );
      logoutSession.closing = true;
      logoutSession.logout();
      logoutSession.notStarted = true;
      /*if (me.onSocketconnect) {
       logoutSession.un('socketconnect', me.onSocketconnect);
       logoutSession.un('socketdisconnect', me.onSocketdisconnect);
       }*/
      me.orders.closeSession(logoutSession);
    }
    if (!allClose) {
      for (var key in me.securities) {
        if (key.indexOf(sessionName + '_') === 0) {
          delete me.securities[key];
        }
      }
    }
  },

  requestSecurity: function (fix, defer, notify) {
    var me = this;
    if(notify) {
      CONTROLLER.showNotification('', Ext.String.format('FIX Server {0} {1}',fix.fixServer.url, fix.name),
          'Start loading security information for ' + fix.name , 3000)
    }
    fix.securityList({'35':'x', '263':0,  '559':'4' }).then(function (l) {
      var key = fix.getMarketKey();
      console.log('securityList set '+key);
      me.securities[key] = l;
      localStorage[CONTROLLER.wsname + '_fix_' + key] = (new Date()).toDateString();
      defer.resolve(key);
    });
  },

  loadSecurity : function (fix, reload) {
    var me = this,
        deferreds = [];

   // SETTINGS.fix.markets.forEach(function (m) {
      var key = fix.getMarketKey();
      var def = new Ext.Deferred();
      console.log('loadSecurity', key);
      deferreds.push(def);
      if (reload) {
        me.requestSecurity(fix, def, true);
      } else {
        DB.db.listsecurity.get(key).then( function (l) {
          if(l && l.list && l.list.length > 0) {
            me.securities[key] = l.list;
            var fixSecDate = localStorage[CONTROLLER.wsname + '_fix_'+key];
            if (!fixSecDate || ((new Date()).getTime() - (new Date(fixSecDate)).getTime() > 24000*3600)) {
              me.requestSecurity(fix, def, !fixSecDate);
            } else {
              def.resolve(l.list);
            }
          } else {
            me.requestSecurity(fix, def, true);
          }
        }, function () {
          me.requestSecurity(fix, def, true);
        });
      }

    return Ext.Deferred.all(deferreds);
  },


  getSecurity:function (symbol, exschane) {
    function find(symbol) {
      var sec;
      trg = [];
      for (key in me.securities) {
        var trgsec = _.filter(me.securities[key], function (s) {
          return s[55] === symbol;
        })
       // var ar = key.split("_"),
        //    ex = key.split("_").pop();
        trgsec.forEach(function (t) {
         // t.exchange = ex;
          t.server = key;//ar[0];
        })
        if (trgsec.length > 0) {
          trg = trg.concat(trgsec);
        }
      };
      return trg;
    }
    var me = this, trg;

    var def = new Ext.Deferred();
    if(!me.securityLoaded) {
      //me.waitingSecurity.push(function(secs) {
       // def.resolve(find(symbol));
     // });
      //return def.promise;
      return Ext.Deferred.resolved([]);
    } else {
      trg = find(symbol);
      if (trg.length <=0 && symbol.indexOf('.') > 0) {
        trg = find(symbol.split(".").shift());
      }
      Ext.defer( function(){
        def.resolve(trg);
      },10)
      return def.promise;
    }
  },


  getSecurityByKey:function (key, symbol) {
    function findSymbol(securities, symbol) {
      return _.find(securities, function (s) {
        return s[55] ===  symbol;
      });
    }

    var me = this,
        def = new Ext.Deferred();
    if (me.securityLoaded) {
      var s = findSymbol(me.securities[key],  symbol);
      def.resolve(s);
    } else {
      Ext.Deferred.all(me.securityPromises).then(
          function () {
            var s = findSymbol(me.securities[key],  symbol);
            def.resolve(s);
          }, function () {
            var s = findSymbol(me.securities[key],  symbol);
            def.resolve(s);
          }
      );
    }
    return  def.promise;
  },

//url

  getSession:function (sessionObj) {
    var me = this,
        fix;
    if (typeof sessionObj === 'string') {
      fix = _.find(me.sessions, function (s) {
        return s.sessionName === sessionObj;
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
      return s[55] === symbol;
    })
    var fix = _.find(me.sessions, function (s) {
      return s.name === sessionName;
    })
    return {session:fix, security:sec}
  },

  findSymbol: function (query, max) {
    var me = this,
        trg = [];
    query = query.toLowerCase();
    for (var key in me.securities) {
      var trgsec = _.filter(me.securities[key], function (s) {
        return s[55] !== '[N/A]' && s[55].toLowerCase().indexOf(query) >= 0;
      })
      var ar = key.split("_"),
          ex = ar.pop();
      trgsec.forEach(function (t) {
        t.exchange = key;
        t.server = key;
      })
      if (trgsec.length > 0) {
        if (max && trgsec.length > max) {
          trgsec.splice(max);
        }
        trg = trg.concat(trgsec);
      }
    };
    return trg;

  },

  filterNotIEXSymbol: function (query, max) {
    var me = this,
        trg = [];
    query = query.toLowerCase();
    for (var key in me.securities) {
      var trgsec = _.filter(me.securities[key], function (s) {
        return s[55] !== '[N/A]' &&  s[207] === 'SOFT' &&  s[55].toLowerCase().indexOf(query) >= 0;
      })
      var ar = key.split("_"),
          ex = ar.pop();
      trgsec.forEach(function (t) {
        t.exchange = key;
        t.server = key;
      })
      if (trgsec.length > 0) {
        if (max && trgsec.length > max) {
          trgsec.splice(max);
        }
        trg = trg.concat(trgsec);
      }
    };
    return trg;

  },

  getMessageType: function (type) {
    var obj = CONTROLLER.serverFiles.fix.messages.message.find(function (m) {
      return m._msgtype == type;
    });
    return obj && obj._name ? obj._name : type;
  },
  // how : false  enumValue || value  ,true  enumValue
  getFieldEnumValue: function (fieldTag, value, how) {
    var enumValue = how ? '' : value;
    var obj = CONTROLLER.serverFiles.fix.fields.field.find(function (f) {
      return f._number == fieldTag;
    });
    if (obj && obj.value) {
      enumValue = obj.value.find(function (enm) {
        return enm._enum == value;
      });
      if (enumValue) {
        enumValue = enumValue._description;
      }

    }
    return enumValue;
  },

  getSecurityObj:function (serverName, exchange, sec48) {
    var me =this;
    return _.find(me.securities[serverName], function (item) {
      return  item[48] == sec48
    });
  },

  clearLog:function () {
    if (this.sessions.length > 0) {
      this.sessions[0].outinMessages = [];
    }

  },
  initParser:function () {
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
                typeof fix.field === 'object' ? [fix.field] : fix.field, function (fl) { return fl['_num'] == k});
        return f;
      }

      function  findComponentChild(c, k) {
        var comp = me.fixComponents[c.index];
        return findChild(comp, k)
      }


      function findChild(fix, k, currentItem) {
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
            }else if ( Array.isArray(fix.component)) {
              fix.component.some(function (c) {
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

      this.parse = function (keyvals) {
        var me = this,
            msgType = _.find(keyvals, function (pair) {
              return pair.split('=').shift() == 35
            });
        msgType = msgType.split('=').pop();
        var mesRule = _.find(me.fixMessages, function (m) {
          return m._msgtype == msgType;
        });
        var topItem = currentItem = {_num: k, field: {35:msgType}, type: '', fix: mesRule, parent: null};

        var kvpair = [], kvpairIndex;
        for (var kv in Object.keys(keyvals)) {

          kvpairIndex =  keyvals[kv].indexOf('=');
          if (kvpairIndex > 0) {
            kvpair[0] = keyvals[kv].substring(0, kvpairIndex);
            kvpair[1] = keyvals[kv].substring(kvpairIndex + 1);

            var k = parseInt(kvpair[0], 10);
            if (findField(me.header, k) || findField(me.trailer, k)) {
              topItem.field[k] = kvpair[1];
            } else if (findField(currentItem.fix, k)) {
              if (currentItem.field[k] && currentItem.type === 'group') {
                currentItem.items.push(Object.assign({}, currentItem.field));
                currentItem.field = {};
              }
              currentItem.field[k] = kvpair[1];
            } else {
              var chld = findChild(currentItem.fix, k, currentItem);
              if (!chld) {
                if (currentItem.type === 'group') {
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
                if(chld.type === 'group') {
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
        if (currentItem.type === 'group') {
          currentItem.items.push(Object.assign({}, currentItem.field));
        }
        return topItem.field;
      }
    }
    return new fixParser(CONTROLLER.serverFiles.fix);
  }

})
