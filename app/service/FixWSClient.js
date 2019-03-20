Ext.define('top.service.FixWSClient', {
    extend: 'Ext.util.Observable',

          statics: {
          outinMessages:[],
          getUTCTimeStamp: function (datetime) {
            var timestamp = datetime || new Date();
            var year = timestamp.getUTCFullYear();
            var month = timestamp.getUTCMonth() + 1;
            var day = timestamp.getUTCDate();
            var hours = timestamp.getUTCHours();
            var minutes = timestamp.getUTCMinutes();
            var seconds = timestamp.getUTCSeconds();
            var millis = timestamp.getUTCMilliseconds();


            if (month < 10) {
              month = '0' + month;
            }
            if (day < 10) {
              day = '0' + day;
            }
            if (hours < 10) {
              hours = '0' + hours;
            }
            if (minutes < 10) {
              minutes = '0' + minutes;
            }
            if (seconds < 10) {
              seconds = '0' + seconds;
            }

            if (millis < 10) {
              millis = '00' + millis;
            } else if (millis < 100) {
              millis = '0' + millis;
            }
            var ts = [year, month, day, '-', hours, ':', minutes, ':', seconds, '.', millis].join('');
            return ts;
          }
    },
    logChanged:function(log){
        var me = this;
        log.server = me.sessionName;
        top.service.FixWSClient.outinMessages.push(log);
        if (top.service.FixWSClient.outinMessages.length > 300) {
          top.service.FixWSClient.outinMessages.splice(0, 50);
        }
        CONTROLLER.fix.fireEvent('log', log);
    },
    constructor: function (config) {
      var me = this;
      me.superclass.constructor.call(
          this
      );

      Ext.apply(me,{
        connected: false,
        notStarted : true,
        outgoingSeqNum : 0,
        incomingSeqNum : 0,
        subscribers : [],
        tagSubscribers : [],

        defaultHeartbeatSeconds:60,
        sendHeartbeats: true,
        expectHeartbeats: true,
        testRequestID :1,
        listRequests:{},
        logined : false,
        delayedRequests: [],
        sendedMessages: []
      });

      me.parser = config.parser;
      if (config.fixServer.active) {
        me.openSession(config);
      } else {
        me.fixServer = config.fixServer;//SETTINGS.fix.servers[0];
        me.url = me.fixServer.url;
        me.senderCompID = me.fixServer.senderCompID;//"CRIMEA";//"CITY";//"BOSKO2";//config.senderCompID || window.user_login;UBS
        me.targetCompID = me.fixServer.targetCompID;//"Fats Fast Market";//"Fats Fast Market";//SERBIA";//config.targetCompID || "SERBIA";//EXECUTOR";
        me.fixVersion =  me.fixServer.fixVersion;//"FIX.4.4";//config.fixVersion ||
        me.sessionName = me.fixServer.name;

      }
    },

    reopenSession: function(config) {
      var me = this;
      me.logout();
      me.outgoingSeqNum = 0;
      Ext.defer(function(){
        me.openSession(config);
        CONTROLLER.fix.orders.reload();
      }, 100);
    },

    getMarketKey: function(){
      return this.sessionName;// (this.sessionName+'_'+m).replace(/\s/g, '');
    },

    openSession:function(config) {
        var me = this;
        var SOHCHAR = String.fromCharCode(1);
        var ENDOFTAG8 = 10;
        var STARTOFTAG9VAL = ENDOFTAG8 + 2;
        var SIZEOFTAG10 = 8;
        me.notStarted = false;
        config = config || {};
        me.fixServer = config.fixServer;//SETTINGS.fix.servers[0];
        me.url = me.fixServer.url;
        me.senderCompID = me.fixServer.senderCompID;//"CRIMEA";//"CITY";//"BOSKO2";//config.senderCompID || window.user_login;UBS
        me.targetCompID = me.fixServer.targetCompID;//"Fats Fast Market";//"Fats Fast Market";//SERBIA";//config.targetCompID || "SERBIA";//EXECUTOR";
        me.fixVersion =  me.fixServer.fixVersion;//"FIX.4.4";//config.fixVersion ||
        me.sessionName = me.fixServer.name;
        me.timeOfLastOutgoing = new Date().getTime();
        me.timeOfLastIncoming = new Date().getTime();

        headerFields =['8','9','35','49','56','34','52','1156'];
        try {
            var websocket = new WebSocket( me.url);
            me.websocket = websocket;
            var me = this;
            me.buffer = '';
            websocket.binaryType = "arraybuffer";//"blob"
            websocket.onopen = function (evt) {
              me.waitForConnection().then (
                  function(){
                    me.wasOpened = true;
                    me.connected = true;
                      me.toLog("$ CONNECTED-----------------------------------");
                    me.fireEvent('socketconnect', me, this, arguments);
                    me.logChanged({icon:'connected', msg:'Connected '+me.sessionName, 'dir':'net', sender:me.targetCompID});
                  }
              )
            };

            websocket.onclose = function (evt) {
               me.toLog("$ DISCONNECTED");
                me.connected = false;
                me.logined = false;

              me.fireEvent('socketdisconnect', me, this, arguments);
                me.logChanged({icon:'disconnected', msg:'Disconnected '+me.sessionName, 'dir':'net', sender:me.targetCompID});
                if (me.heartbeatIntervalID){
                    clearInterval(me.heartbeatIntervalID);
                }
            };
            websocket.onmessage = function (evt) {
                var s = evt.data;
             //   console.log('l=', s.byteLength, evt);
                onMessage(s)
            };
            websocket.onerror = function (evt) {
               me.toLog("$ ERROR");
                me.logChanged({msg:'Socket err '+me.sessionName, 'dir':'net', sender:me.targetCompID});
                if (!me.wasOpened) {
                    me.fireEvent('socketerror', me, evt);
                }
            };
        } catch (e) {
            me.fireEvent('socketerror', me, e);
            me.logChanged({msg:'Socket exeption '+me.sessionName, 'dir':'net',sender:me.targetCompID});

        }





        function checksum(str) {
            var chksm = 0;
            for (var i = 0; i < str.length; i++) {
                chksm += str.charCodeAt(i);
            }

            chksm = chksm % 256;

            var checksumstr = '';
            if (chksm < 10) {
                checksumstr = '00' + (chksm + '');
            }
            else if (chksm >= 10 && chksm < 100) {
                checksumstr = '0' + (chksm + '');
            }
            else {
                checksumstr = '' + (chksm + '');
            }

            return checksumstr;
        }


        function parse(msg) {
            var fix = {}, msgType= null,
            keyvals = msg.split(SOHCHAR);
            return me.parser.parse(keyvals);//parse(msg);

        }

        function onMessage(data) {
            var pdata = new Uint8Array(data);
            data = '';
            for(var j=0; j <pdata.length;j++ ){
                    data+= String.fromCharCode(pdata[j]);
            }
            me.buffer = me.buffer + data;
            while (me.buffer.length > 0) {
                //====================================Step 1: Extract complete FIX message====================================

                //If we don't have enough data to start extracting body length, wait for more data
                if (me.buffer.length <= ENDOFTAG8) {
                    return;
                }
                var _idxOfEndOfTag9Str = me.buffer.substring(ENDOFTAG8).indexOf(SOHCHAR);
                var idxOfEndOfTag9 = parseInt(_idxOfEndOfTag9Str, 10) + ENDOFTAG8;

                if (isNaN(idxOfEndOfTag9)) {
                    var error = '[ERROR] Unable to find the location of the end of tag 9. Message probably malformed: '
                        + me.buffer.toString();
                   me.toLog(error);
                    return;
                }


                //If we don't have enough data to stop extracting body length AND we have received a lot of data
                //then perhaps there is a problem with how the message is formatted and the session should be killed
                if (idxOfEndOfTag9 < 0 && me.buffer.length > 100) {
                    var error = '[ERROR] Over 100 character received but body length still not extractable.  Message malformed: '
                        + me.buffer.toString();
                   me.toLog(error);
                    return;
                }


                //If we don't have enough data to stop extracting body length, wait for more data
                if (idxOfEndOfTag9 < 0) {
                    return;
                }

                var _bodyLengthStr = me.buffer.substring(STARTOFTAG9VAL, idxOfEndOfTag9);
                var bodyLength = parseInt(_bodyLengthStr, 10);
                if (isNaN(bodyLength)) {
                    var error = "[Unable to parse bodyLength field. Message probably malformed: bodyLength='"
                        + _bodyLengthStr + "', msg=" + me.buffer.toString()
                   me.toLog(error);
                    //return;
                  me.buffer = '';
                  return;
                }

                var msgLength = bodyLength + idxOfEndOfTag9 + SIZEOFTAG10;
                //If we don't have enough data for the whole message, wait for more data
                if (me.buffer.length < msgLength) {
                    return;
                }

                //Message received!
                var msg = me.buffer.substring(0, msgLength);
                if (msgLength == me.buffer.length) {
                    me.buffer = me.buffer.substring(msgLength);
                }
                else {
                    var remainingBuffer = me.buffer.substring(msgLength);
                    me.buffer = remainingBuffer;
                }

                //====================================Step 2: Validate message====================================

                var calculatedChecksum = checksum(msg.substr(0, msg.length - 7));
                var extractedChecksum = msg.substr(msg.length - 4, 3);

                if (calculatedChecksum !== extractedChecksum) {
                    var error = '[WARNING] Discarding message because body length or checksum are wrong (expected checksum: '
                        + calculatedChecksum + ', received checksum: ' + extractedChecksum + '): [' + msg + ']'
                   me.toLog(error);
                    return;
                }
                //$$$

                ///$$$
               me.toLog(msg);
               var trgMsg = parse(msg);
               var msgType = CONTROLLER.fix.getMessageType(trgMsg[35]);
               //$$$
                if(!me.logined &&  trgMsg[35] != 'A'){
                  if (trgMsg[35] == 5){
                    me.send({'35': 2, '7':1, '16':0}); //resend;
                  } else {
                    me.logChanged({msg:msg, type: msgType, 'dir':'out', sender:trgMsg[49], target:trgMsg[56]});
                    me.toLog('[ERROR] First message must be logon:' + msg);
                    me.websocket.close();
                    return;
                  }
                } else if(me.logined) {
                  if (me.lastRrocessedIncoming + 1 != trgMsg[34]) {
                    if(!me.gapMode) {
                      me.send({'35': '2','7': me.lastRrocessedIncoming + 1, '16':'0'}); //Resend Request <2> message
                      console.log('---------------------------------------set GAP mode',me.lastRrocessedIncoming + 1 );
                      me.gapMode = true;
                    }
                    console.log('skip', trgMsg[34]);
                    continue;
                  } else  if ( trgMsg[35] == 4 && trgMsg[123] === 'Y') {//gap mode
                    me.lastRrocessedIncoming = parseInt(trgMsg[36], 10) - 1
                    console.log('set next-1',me.lastRrocessedIncoming );
                    continue;
                  } else if (me.gapMode) {
                    me.gapMode = false;
                    console.log('--------------------------------------------reset GAP mode');
                  }

                }
                  me.lastRrocessedIncoming = parseInt(trgMsg[34], 10);

                  ///$$$
               me.logChanged({msg:msg, type: msgType, 'dir':'in', sender:trgMsg[49], target:trgMsg[56]});
                me.toLog(trgMsg);
                me.timeOfLastIncoming = new Date().getTime();

                me.on('msg_A', function(fix){ //loginHandler
                    me.lastRrocessedIncoming = parseInt(fix[34], 10);
                    me.toLog('$$$ init heartbeat');
                        var heartbeatInMilliSecondsStr = _.isUndefined(fix[108] )? me.defaultHeartbeatSeconds : fix[108];
                        var heartbeatInMilliSeconds = parseInt(heartbeatInMilliSecondsStr, 10) * 1000;
                        //==Set heartbeat mechanism
                    if (me.heartbeatIntervalID){
                        clearInterval(me.heartbeatIntervalID);
                    }
                   me.heartbeatIntervalID = setInterval(function () {
                            var currentTime = new Date().getTime();
                            //==send heartbeats
                            if (currentTime - me.timeOfLastOutgoing > heartbeatInMilliSeconds && me.sendHeartbeats) {
                                me.send({'35': '0'}); //heartbeat
                            }
                            //=ask counter party to wake up
                            if (currentTime - me.timeOfLastIncoming > (heartbeatInMilliSeconds * 1.5)&& me.expectHeartbeats) {
                                me.send({'35': '1','112': me.testRequestID++}); //test req id
                            }

                            //==counter party might be dead, kill connection
                            if (currentTime - me.timeOfLastIncoming > heartbeatInMilliSeconds * 2 && me.expectHeartbeats) {
                                var error = '[ERROR] No heartbeat from counter party in milliseconds ' + heartbeatInMilliSeconds * 1.5;
                               me.toLog(error);
                                websocket.close();
                               /* ctx.stream.end();
                                ctx.sendNext({
                                    data: error,
                                    type: 'error'
                                });*/
                                return;
                            }

                        }, heartbeatInMilliSeconds / 2); //End Set heartbeat mechanism==
//==When session ends, stop heartbeats


                    });

              me.toLog('fire msg_' + trgMsg[35]);

                me.fireEvent('msg_' + trgMsg[35], trgMsg, me);
                me.fireEvent('msg', msg, me);

                if (me.subscribers) {
                  var subForMsg = me.subscribers[msg[35]];
                  Ext.each(subForMsg, function (sub) {
                    sub.call(me, msg);
                  });
                }
                if (me.tagSubscribers ) {
                  Ext.each(me.tagSubscribers, function(tag){
                        if (msg[tag]) {
                          var subForMsg = me.tagSubscribers[tag];
                          Ext.each(subForMsg, function (sub) {
                            sub.call(me, msg);
                          });
                        }
                  });
                }

                }

            }


        function onError(evt) {
           me.toLog("$ ERROR> " + evt.data);
            me.logChanged({msg:'evt.data', 'dir':'net', type:'err'});

        }

        this.parse = function(msg){
          return parse(msg);
        },
        this.toLog = function(t) {
            console.log("FIX:", t);
        }

        this.clearLog = function(){
          top.service.FixWSClient.outinMessages = [];
        }

        this.waitForConnection = function() {
          var deferred = new Ext.Deferred();
            function check(){
              if (websocket.readyState === 1){
                deferred.resolve();
                return true;
              }
              return false;
            }
            if (!check()){
                Ext.Deferred.delay(100).then(check);
            }
          return deferred.promise;
        };

        this.send= function(message) {
          var me = this;
          console.log('in send me.buffer.', me.buffer.length)
          if(!me.logined && message[35] != 'A'){
            me.delayedRequests.push(message);
            me.toLog('send delayed');
          } else {
            var  fixMessage = prepareFixMsg(message);
            me.toLog(' > ' +fixMessage);
            var msgType = CONTROLLER.fix.getMessageType(message[35]);
            me.logChanged({msg:fixMessage, type: msgType, 'dir':'out', sender:me.senderCompID, target:me.targetCompID});
            me.sendedMessages.push(fixMessage);
            if (me.sendedMessages.length > 100) {
              me.sendedMessages.shift();
            }
            var buf = new Uint8Array(fixMessage.length);
            for(var j = 0; j<fixMessage.length;j++){
              buf[j]= fixMessage.charCodeAt(j);
            }
            me.fireEvent('sentmessage', me, fixMessage);
            websocket.send(buf);//Message);
            console.log('in send me.buffer..', me.buffer.length)
            return me.outgoingSeqNum;
          }
        }

        this.prepareMsg= function(message) {
            var me = this,
                fixMessage = prepareFixMsg(message);
            return fixMessage;
        }

        this.close = function () {
            if (websocket){
              websocket.close();
            }
        }

        //Get Security List
        //559:4, 100:XVIE 263:0
        this.securityList=function(req){
            var me = this, list =[],
                deferred = new Ext.Deferred(),
                id = me.outgoingSeqNum+1;
                req['35'] = 'x';
                req['320'] =  'x_'+me.sessionName+'_'+id;
                req['263'] = 0;
                req['559'] = 4;
               // listRequests[req['320']] = {data:[]}
                me.on('msg_y', onSecurityList)
                me.send(req);

            function onSecurityList(msg) {
                if (msg[320] == req[320] && msg[560] == 0) { //320	SecurityReqID , SecurityRequestResult <560>=0 Valid result
                    if (msg[146] && msg[146].length > 0) {
                        list = list.concat(msg[146]);
                    }
                  this.timerX && clearTimeout(this.timerX);
                    this.timerX = setTimeout(function() {
                    //if (msg[893] && msg[893] == "Y") {
                        me.un('msg_y', onSecurityList)
                        console.log('Filled '+req['100']+' '+list.length);
                        deferred.resolve(list);
                        }, 500);
                        DB.db.listsecurity.put({t100: me.getMarketKey(req[100]), list: list}).
                            then(function (result) {
                                console.log(result);
                            })['catch'](function (error) {
                                console.log(error);
                            })

                    }

                }
          return deferred;
            }






        function prepareFixMsg(msgraw) {
//            var convertToFIX = exports.convertToFIX = function(msgraw, fixVersion, timeStamp, senderCompID, targetCompID, outgoingSeqNum){
          var msg = {};
          var headermsgarr = [];
          var bodymsgarr = [];
          var trailermsgarr = [];

          for (var tag in msgraw) {
            if (msgraw.hasOwnProperty(tag)) {
              msg[tag] = msgraw[tag];
            }
          }

          function populateMsg(msg) {
            for (var tag in msg) {
              if (msg.hasOwnProperty(tag)) {
                if (msg[tag] instanceof Array) {
                  for (var j = 0; j < msg[tag].length; j++) {
                    populateMsg(msg[tag][j]);
                  }
                } else if (typeof msg[tag] === 'object') {
                  populateMsg(msg[tag]);
                } else {
                  if (msg.hasOwnProperty(tag)
                      && tag !== '8'
                      && tag !== '9'
                      && tag !== '35'
                      && tag !== '10'
                      && tag !== '52'
                      && tag !== '49'
                      && tag !== '56'
                      && tag !== '34'
                      && tag !== ""
                  ) bodymsgarr.push(tag, '=', msg[tag], SOHCHAR);
                }
              }
            }
          }


          delete msg['9']; //bodylength
          delete msg['10']; //checksum

          //TODO why is there a timestamp when a timeStamp is passed in?
          //var timestamp = new Date();

          //msg['8'] = fixVersion; //fixversion
          //msg['52'] = timeStamp; //timestamp
          //msg['49'] = senderCompID; //sendercompid
          //msg['56'] = targetCompID; //targetcompid
          //msg['34'] = outgoingSeqNum; //seqnum

          me.outgoingSeqNum++;
          headermsgarr.push('35=' + msg['35'], SOHCHAR);
          headermsgarr.push('52=' + top.service.FixWSClient.getUTCTimeStamp(), SOHCHAR);
          headermsgarr.push('49=' + me.senderCompID, SOHCHAR);
          headermsgarr.push('56=' + me.targetCompID, SOHCHAR);
          headermsgarr.push('34=' + me.outgoingSeqNum, SOHCHAR);

          populateMsg(msg);

          var headermsg = headermsgarr.join('');
          var trailermsg = trailermsgarr.join('');
          var bodymsg = bodymsgarr.join('');

          var outmsgarr = [];
          outmsgarr.push('8=', me.fixVersion, SOHCHAR);
          outmsgarr.push('9=', (headermsg.length + bodymsg.length + trailermsg.length), SOHCHAR);
          outmsgarr.push(headermsg);
          outmsgarr.push(bodymsg);
          outmsgarr.push(trailermsg);

          var outmsg = outmsgarr.join('');

          outmsg += '10=' + checksum(outmsg) + SOHCHAR;

          return outmsg;

        }
    },


    initComponent: function () {
        var me = this;
        me.addEvents(
            'socketconnect', //this,connect event details,Arguments passed to the connect string
            'socketdisconnect',
            'socketreconnect',
            'socketreconnectfailed',
            'socketreconnecting',
            'socket_symbols_init',
            'socket_symbols_update'
        );
        me.callParent();
    },

////////////////////////////////////////////////////////////////////////////////////////////////////////////
    ///Session handlers




    login : function(callback){
        var me = this, timerId;
        function onLogin(msg){
            if (timerId) {
                clearTimeout(timerId);
                timerId = 0;
            }
          if (msg) {
              me.logined = true;
              me.un('msg_A',onLogin);
              while(me.delayedRequests.length > 0){
                  var r = me.delayedRequests.shift();
                  me.send(r);
              }
          }
          if(callback){
                  callback(msg);
            }
        }
        timerId =Ext.defer(function(){
            console.log('FIX logiin break ontime' );
            onLogin();
        }, 5000);

        me.toLog('$$$send Login '+me.logined);
        me.on('msg_A',onLogin);
        me.send({  '35': 'A', '90': '0', '108': me.defaultHeartbeatSeconds, 98: '0', 141:'Y'});//login
     },

    logout: function(){
      var me = this;
      if (me.connected) {
        me.send({  '35': '5'});
      }
      me.outgoingSeqNum = 0;
      Ext.defer(function(){
        if(me.close)me.close();
      }, 100);
    },

    //
    subscribe: function(msgFilter, callback){
        if (typeof msgFilter !== 'object'){
          msgFilter = {msg:msgFilter};
        }
        var key = msgFilter.msg ? msgFilter.msg : msgFilter.tag,
            subs = msgFilter.msg ? this.subscribers : this.tagSubscribers;
        if (!subs[key]){
            subs[key] = [];
        }
        subs[key].push(callback);
    },

    unsubscribe: function(msgFilter, callback){
        if (typeof msgFilter !== 'object'){
          msgFilter = {msg:msgFilter};
        }
        var key = msgFilter.msg ? msgFilter.msg : msgFilter.tag,
            subs = msgFilter.msg ? this.subscribers : this.tagSubscribers;
        if (subs[key]){
          var ind = subs[key].indexOf(callback);
          if (ind>=0){
            subs[key].splice(ind,1);
          }
          if (subs[key].length<=0){
            delete subs[key];
          }
        }
    }



});
