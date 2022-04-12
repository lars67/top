Ext.define('top.service.PSService', {
    extend: 'Ext.util.Observable',
    cached: {},
    cachedSymbols: {},
    cachedSymbolKeys: [],
    underlyings: null,
    connected: false,
    contracts: null,
    waitedCalbbacks: [],
    delayedCommands: [],
    messagesTypes1: [],
    currencies: null,
   // instruments: [],
    needFireEvent: ['add_trade', 'delete_trade'],

    reInit: function (callback, loginObj) {
        this.inited = false;
        this.initing = false;
        this.cached = {},
        this.contracts = null,
        this.waitedCalbbacks = [],
        this.delayedCommands = [],
        this.messagesTypes1 = []
        this.init(callback, loginObj)
    },
//
//response cmd="REGISTER_USER"><row result="OK" msg="Mail message with regisrtation code wiil be send to victor_tci@mail.ru"/></response>
  signin: function(values, callback) {
      var me = this;
      var communicator = new me.PScommunicator(SETTINGS.portfolioServer.wsUriLogin,
        function () {
        console.log('REGISTER_USER Parameters', values);
          communicator.sendCommand('REGISTER_USER', values)
        },
        function (msg) {
          communicator.close();
          if (top.tools.Util.getAttr('result',msg))
         // console.log(msg);
          callback(top.tools.Util.getAttr('result',msg)==="OK",
              top.tools.Util.getAttr('msg',msg));
      });

    },
  //<cmd _name="LOGIN" ticket="3BC21AEF-78BE-4181-B77A-7D2620E94F4B" messageId="0" />
  //"<response cmd="LOGIN" status="-2" msg="Invalid command name"/>"
  confirmation: function(ticket, callback) {
    var me = this;
    me.ps = SETTINGS.portfolioServer;
    var communicator = new me.PScommunicator(me.ps.wsUriLogin,
        function () {
          communicator.sendCommand('GET_AVAILABLE_SERVERS', {SERVER_TYPE:'W'})},
        function (msg) {
          communicator.close();
         // console.log(msg);
          me.dataCommunicatorInit(ticket, callback)
        });
  },
  dataCommunicatorInit: function(ticket, callback,callback2) {
      var me = this;
    me.communicator = new me.PScommunicator(me.ps.wsUri, function () {
      me.communicator.sendCommand('LOGIN', {
        ticket: ticket,
        messageId: 0
      }, function (response) {
        //<row name="denmark" second_name="denmark" country_id="208" country="Denmark" valid_till="2019-01-12" valid_days="31" group="Default"/><row property="portfolio_acess" value="Yes"/><row property="FIX_access" value="Yes"/><row property="option_access" value="Yes"/><row property="chart_access" value="Yes"/><row property="max_subscriptions" value="100"/><row property="max_market_page_size" value="100"/><row property="Icecream" value="5"/>
        /*0: {name: "test11", second_name: "test11", valid_till: "2018-12-28", valid_days: "29", group: "Default"}
        1: {property: "portfolio_acess", value: "Yes"}
        2: {property: "FIX_access", value: "Yes"}
        3: {property: "option_access", value: "Yes"}
        4: {property: "chart_access", value: "Yes"}
        5: {property: "max_subscriptions", value: "100"}
        6: {property: "max_market_page_size", value: "100"}
        7: {property: "Icecream", value: "5"}*/

        if (!Array.isArray(response)) {
          callback && callback(false, top.tools.Util.getAttr('msg',response));
          return;
        }
        me.dataServerReady = true;
          window.loginOptions =  response
              .filter(function(row){return row.property})
              .reduce(function(acc, row){
                  acc[row.property] = row.value;
                  return acc;
              }, {})
          if(!window.loginOptions){
              window.loginOptions= {};
          }
        if(callback){
          var nameRow = response.find(function(row){
            return row.country
          })
          if (nameRow) {
            window.user_country = nameRow.country
          }
          callback(true);
          return;
        }
        me.requestDone = 0;
        me.requestDictionary("trade_types");
        me.requestData("portfolios", callback);
        me.requestData("currencies", callback);
        me.requestData("countries", callback);
        me.requestData("sectors", callback);
        me.subscribeMessages();
        while (me.delayedCommands.length > 0) {
          var c = me.delayedCommands.shift();
          me.communicator.sendCommand(c.command, c.params, c.callback);

        }

        callback2();
        Ext.defer(function () {
          me.communicator.checkPortfolioChanges = function () {
            me.requestData("portfolios");
          }
        }, 1000);

      });
    });
  },



    init: function (callback, loginObj) {
        var me = this;

        if (me.inited) {
            callback();
        } else {
            if (me.initing) {
                me.waitedCalbbacks.push(callback);
                return;
            }
            me.initing = true;
            me.ps = SETTINGS.portfolioServer;
            if (loginObj) {
                Ext.apply(loginObj, {SERVER_TYPE: 'W'});
            }
            var communicator = new me.PScommunicator(me.ps.wsUriLogin, function () {
                    communicator.sendCommand('GET_TICKET', loginObj || {
                            login: window.user_login,
                            pwd: window.user_pwd,
                            SERVER_TYPE: 'W'
                        });
                },
                function (msg) {
                    me.portfolioUser = (loginObj && loginObj.login) || window.user_login;
                    communicator.close();
                    var msgResult = top.tools.Util.getAttr('msg',msg),
                        ticket = top.tools.Util.getAttr('ticket',msg)
                    if (!msgResult && ticket) {
                      if (msg.indexOf('<row') >= 0 ){
                        //<row host="https://top.softcapital.com" port="2101" secure="0" type="W"/>
                        var row = top.tools.Util.parseXML(msg);
                        row = row.find(function(m){return m.type==='W'});
                        if(row) {
                         SETTINGS.portfolioServer.wsUri = me.ps.wsUri
                              /*Ext.String.format('ws{0}://{1}:{2}/',
                                  row.secure !== '0' ? 's':'',
                                  row.host.replace(/http[s]*\/\//i, ''),
                                  row.port);*/
                        } else {
                         // callback(false, 'PS DATA Server is absent');
                         // return;
                        }

                      }
                       me.dataCommunicatorInit(ticket, null, function(){

                           callback(true)
                       })
                    } else {
                        //Ext.Msg.alert('Problem', 'Login or Password is incorrect for PS Server ');
                      callback(false, msgResult);
                    }
                }
            );


        }
    },
    close: function() {
      me.communicator && me.communicator.close();
    },


    requestDictionary: function (name) {
        var me = this;
        me.communicator.sendCommand('DICTIONARY', {name: name}, function (data) {
            me[name] = Array.isArray(data) ? data : [];
        })
    },
    requestData: function (name, callback) {
        var me = this;

        me.communicator.sendCommand(name, {}, function (data) {
            me.requestDone++;
            me[name] = Array.isArray(data) ? data : [];
            if (me.requestDone == 4) {
                me.inited = true;
                me.initing = false;
                if (callback) callback();
                me.waitedCalbbacks.forEach(function (c) {
                    c();
                });
                me.waitedCalbbacks = [];

            }
        });
    },

    processMessage: function (recordData, share) {
        var me = this;
        me.sendCommand('SHARE_PORTFOLIO_CONTENT',
            {PORTFOLIO_ID: recordData.portfolio_id, SHARE_USER: recordData.from, SHARE: share}, function (rez) {
                if (Array.isArray(rez)) {
                    DB.getParam("portfolio_requests").then(function (doc) {
                        if (doc && doc.value) {
                            var r = doc.value.find(function (d) {
                                return rez[0].portfolio_id == d.portfolio_id
                            })
                            if (r) {
                                var ind = doc.value.indexOf(r);
                                if (ind >= 0) {
                                    doc.value.splice(ind, 1);
                                    DB.setParam("portfolio_requests", doc.value);
                                    me.messagesTypes1 = doc.value;
                                }
                            }
                        }
                        me.sendCommand('FRIENDS', {}, function (friends) {
                            var fr = null;
                            if (Array.isArray(friends)) {
                                fr = friends.find(function (f) {
                                    return f.name == recordData.from;
                                });
                            }
                            if (!fr) {
                                me.sendCommand('ADD_FRIEND', {NAME: recordData.from}, function () {
                                });
                            }
                        });
                        me.fireEvent('message_type_1', doc.value);
                    });
                } else {
                    //me.errorMsg(rez);
                }

            });
    },
    subscribeMessages: function () {
        var me = this;
        me.communicator.sendCommand('MESSAGES', {REQUEST_TYPE: 1}, function (data) {
            if (Array.isArray(data)) {
                var data1 = data.filter(function (d) {
                    return d.type == 1
                })
                if (data1.length) {
                    me.messagesTypes1 = data1.filter(function (d) {
                        return !d.hasOwnProperty('content_acess')
                    });
                    me.fireEvent('message_type_1', data1);
                    data1.forEach(function (rec) {
                        //<row type="1" from="test" text="Portfolio content shared" portfolio_id="69" portfolio="Shared2" content_acess="1"
                        if (!rec.content_acess) {//answer

                            var win = CONTROLLER.showNotificationDlg('REQUEST SHARE',
                                {

                                    items: [
                                        {
                                            html: 'from: <b>' + rec.from + '</b><br>portfolio: <b>' + rec.portfolio + '</b><p>' + rec.text + '</p>'
                                        }
                                    ],
                                    bbar: [
                                        {xtype: 'tbfill'},

                                        {
                                            text: 'Accept',
                                            iconCls: 'icon-accept',
                                            tooltip: 'Accept share',
                                            handler: function () {
                                                me.processMessage(rec, 1);
                                                win.close();
                                            }
                                        },
                                        {
                                            text: 'Decline',
                                            iconCls: 'icon_delete',
                                            tooltip: 'Decline share',
                                            handler: function () {
                                                me.processMessage(rec, 0);
                                                win.close();
                                            }
                                        },
                                        {xtype: 'tbfill'}

                                    ]

                                }
                            );
                        } else {
                            CONTROLLER.showNotification('', 'from: ' + rec.from + '. portfolio: ' + rec.portfolio, rec.text, 10000);
                        }
                    });
                }

                var dataNot1 = data.filter(function (d) {
                    return d.type != 1
                })
                if (dataNot1.length > 0) {
                    dataNot1.forEach(function (d) {
                        CONTROLLER.showNotification('', 'from: ' + d.from + '. portfolio: ' + d.portfolio, d.text, 10000);
                    });
                  me.fireEvent('message_type_1', []);
                }
            } else {
                me.messagesTypes1 = [];
                me.fireEvent('message_type_1', []);
            }

        })
    },
    fireEventIfNeed: function(command){
        var com = command.toLowerCase();
        if(this.needFireEvent.includes(com)){
            WINDOWSMNG.fireEvent('ps_command_'+com);
        }
    },
    sendCommand: function (command, params, callback) {
        if (this.communicator) {
            this.fireEventIfNeed(command);
            return this.communicator.sendCommand(command, params, callback);

        } else {
            this.delayedCommands.push({command: command, params: params, callback: callback});
        }

    },
    sendCommands: function (commands, callback) {
        if (this.communicator) {
            return this.communicator.sendCommands(commands, callback);
        }

    },

    //USD ->United State
    getCountryByCurrency: function (cur, getobj) {
        var me = this, currency, country;
        if (me.cached[cur] && !getobj) {
            return me.cached[cur];
        } else {

            country = me.countries.find(function (c) {
                return c.a2 == cur.substr(0, 2);
            });
            if (country && !getobj) {
                me.cached[cur] = country.name;
            }
            return getobj ? country :
                country ? country.name : 'World';
        }
    },

    getCountryById: function (cId, cur) {
        var me = this, key = 'cou_' + cId;
        if (cId) {
            if (me.cached[key]) {
                return me.cached[key];
            } else {
                var country = me.countries.find(function (c) {
                    return c.country_id == cId;
                });
                if (country) {
                    me.cached[key] = country;
                }
                return country;
            }
        } else {
            if (cur) {
                return me.getCountryByCurrency(cur, true);
            }
        }
    },

    getSectorById: function (secId) {
        var me = this, key = 'sec_' + secId;
        if (me.cached[key]) {
            return me.cached[key];
        } else {

        }
        var sec = me.sectors.find(function (c) {
            return c.industry_sector_id === secId;
        });
        if (sec) {
            me.cached[key] = sec;
        }
        return sec;
    },
/*
  loadInstruments: function (isLoad) {
    var me = this;
    if (isLoad) {
      me.communicator.sendCommand('MASS_INSTRUMENTS',{}, function (data) {
        console.log(data)
        me.instruments = Array.isArray(data) ? data : [];
        me.instruments = me.instruments.map(function (i) {
          return {symbol: i.symbol, name: i.name, country: 'United-States', exch: 'IEX', src: 'iex'};
        })

        //  var m = me.instruments.map(function(i) { return {symbol: i.symbol, data: i}});
        DB.db.instruments.put({symbol:'symbol', data:me.instruments}).then(function(lastKey) {
        })['catch'](Dexie.BulkError, function (e) {
          console.log ("Some raindrops did not succeed");
        });
      });
    } else {
      DB.db.instruments.get('symbol').then(function (data) {
        if (data && data.data) {
          me.instruments = data.data;
        }
      })
    }
  },

  isIEX : function(symbol) {
    return Boolean(this.instruments.find(function(i) { return i.symbol === symbol }));
  },

  searchInstruments: function (txt, maxRecords) {
        txt = txt.toLowerCase();
        var me = this, result = [], limit = maxRecords || 25;
        if (me.cachedSymbols[txt]) {
          return me.cachedSymbols[txt]
        }
          me.instruments.some(function(i) {

            if (i.symbol.toLowerCase().indexOf(txt) >= 0 || i.name.toLowerCase().indexOf(txt) >= 0) {
              result.push(i);
              limit--;
            }

            return !limit
          });
          if (me.cachedSymbolKeys.length > 15) {
            var key = me.cachedSymbolKeys.shift();
            delete me.cachedSymbolKeys(key);
          }
          if(result.length) {
            me.cachedSymbolKeys.push(txt);
            me.cachedSymbols[txt] = result;
          }
        return result;
  },

*/
    PScommunicator: function (wsUri, openCallback, loginCallback) {
        var websocket = new WebSocket(wsUri);
        var msgID = 0;
        var me = this;
        var handlers = {};
        var buffer = null;
        var sbuffer = '';
        var isLogin = !!loginCallback;
        me.closeCallback = null;
        me.errorCallback = null;
        me.stateCallback = null;
        me.checkPortfolioChanges = null;

        websocket.binaryType = "arraybuffer";
        websocket.onopen = function (evt) {
            toLog("$ CONNECTED");
            if (openCallback) {
                openCallback(evt);
            }
            sendState('CONNECTED');
        };
        websocket.onclose = function (evt) {
          toLog("$ DISCONNECTED");
          if (me.closeCallback) {
                me.closeCallback(evt);
            }
            sendState('DISCONNECTED');
        };
        websocket.onmessage = function (evt) {
            onMessage(evt)
        };
        websocket.onerror = function (evt) {
            toLog("$ ERROR");
            if (me.errorCallback) {
                me.errorCallback(evt);
            }
            sendState('ERROR');
        };
        function sendState(state) {
            if (me.stateCallback) {
                me.stateCallback(state);
            }
        }

        function toLog(t) {
           // console.log('$PS:' + t);
        }


        function appendBuffer(buffer1, buffer2) {
            var tmp = new Uint8Array(buffer1.byteLength + buffer2.byteLength);
            tmp.set(new Uint8Array(buffer1), 0);
            tmp.set(new Uint8Array(buffer2), buffer1.byteLength);
            return tmp.buffer;
        };

        function ab2str(buf) {
            var str = "";
            var ab = new Uint8Array(buf);
            var abLen = ab.length;
            var CHUNK_SIZE = 2 * 4096;
            var offset, len, subab;
            for (offset = 0; offset < abLen; offset += CHUNK_SIZE) {
                len = Math.min(CHUNK_SIZE, abLen - offset);
                subab = ab.subarray(offset, offset + len);
                str += String.fromCharCode.apply(null, subab);
            }
            return str;
        }

      function handleCodePoints(array) {
        var CHUNK_SIZE = 0x8000; // arbitrary number here, not too small, not too big
        var index = 0;
        var length = array.length;
        var result = '';
        var slice;
        while (index < length) {
          slice = array.slice(index, Math.min(index + CHUNK_SIZE, length)); // `Math.min` is not really necessary here I think
          result += String.fromCharCode.apply(null, slice);
          index += CHUNK_SIZE;
        }
        return result;
      }


      function onMessage(evt) {
            toLog("$ MESSAGE");
            //  if (evt.data instanceof ArrayBuffer) {
            //    sbuffer += ab2str(evt.data);
            //  }
            var bar = new Uint8Array(evt.data);
            sbuffer += handleCodePoints(bar);//String.fromCharCode.apply(null, bar).trim();

            //sbuffer += evt.data;
            //console.log('$PS: onMessage '+sbuffer);
            var iofs = 0;
            sbuffer = sbuffer.trim();
            //?   sbuffer= sbuffer.replace(/""/g, '"');
            var ipr = 0;
            while (sbuffer.length > 0) {
                ipr++;
                if (ipr > 100) {
                    break;
                }
                var req = findResponse(sbuffer);
                if (req) {
                    var xmlData = req[2][1];

                    sbuffer = sbuffer.substring(req[1]).trim();
                    if (isLogin) {
                        loginCallback(req[2][0]);
                        break;
                    }
                    if (!!me.checkPortfolioChanges && req[2][0].indexOf('_PORTFOLIO') > 0) {
                        me.checkPortfolioChanges();
                    }
                    var id = findMessageId(req[2][0]);
                   if (id && handlers[id]) {
                        var fn, hndl = handlers[id];
                        if (typeof hndl !== 'function') {
                            fn = hndl.handler;
                        } else {
                            fn = hndl;
                        }


                        var isCompact = false;/////flag & 0x01;
                        if (typeof fn === 'function') {
                            //console.log('$PS fn return ='+xmlData);
                            var re = /<!\[CDATA\[([^\[\]]*?)\]\]>/im;
                            var m = req[0] && req[2][0].match(re);
                            if (m) {
                                var ar = m[1].split('\n').filter(Boolean),
                                    names = ar.shift().split('\t').filter(Boolean).map(function (n) {
                                        return n.trim().split(' ').shift();
                                    }),
                                    rez = ar.map(function (r) {
                                        var row = {};
                                        r.split('\t').forEach(function (c, ind) {
                                            row[names[ind]] = c;
                                        });
                                        return row;
                                    });
                                console.log('<<<' ,id, rez);

                                fn(rez, id, xmlData);
                            } else {
                                console.log('<<<' ,id, req[0] || req[2][0].indexOf('<row') >= 0 ? top.tools.Util.parseXML(req[2][0]) : req[2][0]);

                                fn(req[0] || req[2][0].indexOf('<row') >= 0 ? top.tools.Util.parseXML(req[2][0]) : req[2][0], id, xmlData);
                            }
                        }
                        if (hndl.one) {
                            delete handlers[id];
                        }

                    }
                }

            }
        }

        var reRespons = [[/<response[^\/>]*>(.+?)<\/response>/i,
            /<response([^\/>]*)\/>/i, '</response>'],
            [/<msg[^\/>]*>(.+?)<\/msg>/i,
                /<msg([^\/>]*)\/>/i, '</msg>']];

        function findResp(s, r1, r2, s2, d1) {
            var i1 = s.search(r1),
                i2 = s.search(r2);
            if (i1 >= 0 && (i2 < 0 || i1 < i2)) {
                return [1, s.indexOf(s2, i1) + d1, s.match(r1)]
            } else if (i2 >= 0 && (i1 < 0 || i2 < i1)) {
                return [0, s.indexOf('/>', i2) + 2, s.match(r2)]
            }
            return null;
        }

      function findResponse(s) {
        var i1 = s.indexOf('<response'),
           i2 = s.indexOf('<msg'),
           ic = s.indexOf('<![CDATA['),
           ic2 = s.indexOf(']]>');
        if (ic > 0 && ic2 > 0) {
          var re = s.match(/<response[^\/>]*>[^<]*<!\[CDATA\[((.|\n|\r)*)]]>[^<]*<\/response>/gmi)
          if (!Array.isArray(re) || re.length !== 2){
            const r2 = s.indexOf('</response>');
            re = [s, s];
          }
          return [2, s.indexOf('</response>', ic) + 11, re];
        } else if (i1 >= 0 && (i2 < 0 || i1 < i2)) {
          return findResp(s, reRespons[0][0], reRespons[0][1], reRespons[0][2], 11);
        } else if (i2 >= 0 && (i1 < 0 || i2 < i1)) {
          return findResp(s, reRespons[1][0], reRespons[1][1], reRespons[1][2], 6);
        }
        return null;
      }

        function findMessageId(mes) {
            var m = mes.match(/messageid="([^"]*)"/i);
            return m ? m[1] : null;
        }

        function onError(evt) {
            toLog("$ ERROR> " + evt.data);
        }

        function doSend(message) {
            websocket.send(message);
        }
        this.close =function(){
          websocket.close();
        }
        this.sendCommand = function (command, params, callback) {
            if (!params) {
                params = {};
            }
            if (!params.messageId) {
                params.messageId = msgID++;
            }
            console.log('>>>',command, params)
            var idh = sendRequest(createXMLRequest(command, params));
            if (callback && idh >= 0)
                handlers[idh] = callback;
            return idh;
        }
        this.sendCommands = function (commands, callback) {
            var ids = [];
            var coms = commands.map(function (com) {
                var params = com.params;
                var command = com.command;
                if (!params) {
                    params = {};
                }
                if (!params.messageId) {
                    params.messageId = msgID++;
                }
                if (callback) {
                    handlers[params.messageId] = callback;
                    ids.push(params.messageId);
                }
                return createXMLRequest(command, params);
            })
            var idh = sendRequest(coms.join('\n'));
            return ids;
        }
        this.close = function () {
            websocket.close();

        }
        this.getWebSocket = function () {
            return websocket;
        }
        sendRequest = function (xml, flag) {
            if (websocket.readyState === WebSocket.OPEN) {
                var mid = findMessageId(xml);
                var useMsgId = mid || msgID++;
                send(useMsgId, "<request>" + xml + "</request>", flag);
                return useMsgId;
            }
            else {
                toLog("RECONNECTED isConnected=" + websocket.readyState);
                return -1;
            }
        }
        createXMLRequest = function (_name, pars) {
            var params = " ";
            if (pars != null) {
                for (var p in pars)
                    params += p + "=\"" + pars[p] + "\" ";
            }
            var command = "<cmd _name=\"" + _name + "\"" + params + "/>"
            //console.log("$PS> " + command);
            return command;
        }

        function sendHeader(buf, id, len, flag) {
            buf.setUint32(0, len, false);
            buf.setUint32(4, id, false);
            buf.setUint8(8, flag);
        }

        function send(id, xml, flag) {
            var ab = new ArrayBuffer(9);
            var buf = new DataView(ab)
            var uint8array = new TextEncoder("utf-8").encode(xml);
            var string = new TextDecoder().decode(uint8array);
            sendHeader(buf, id, uint8array.length, flag);
            websocket.send(ab);
           // websocket.send(xml);
            websocket.send(uint8array.buffer)
        }

    }


});
