Ext.define('top.service.OrderService', {

  send: function(
      isPS,
      isChange,
      formData,
      record,
      order
      /*
       buyOrSell

       portfolio
       type
       tif
       price   +fix
       volume  +fix
       fee
       exchange //fix
       secObj ///fix me.lookupReference('exchange').selection.data ||
      */
  ) {
    var me = this,
        dt = new Date();
    return new Ext.Promise(function (resolve, reject) {
      if (isPS) {
          localStorage.top_lastOrderPortfolioId = formData.portfolioId;
          var idh = CONTROLLER.getPSService().sendCommand('ADD_TRADE', {
            PORTFOLIO_ID: formData.portfolioId,
            TYPE: formData.type,
            SYMBOL: record.Symbol || record.symbol,
            CURRENCY: record.Currency || 'USD',// || portfolio.currency,
            SIDE: formData.buyOrSell,
            PRICE: formData.price,
            VOLUME: formData.volume,
            FEE: formData.fee
          }, {
            //one: true,
            handler: function (data, id, rez) {
              resolve(data)
            }
          });
          if (idh < 0) {
            reject(['', 'PS Server ', 'Trade is not sent.']);

          }
      }
      else {
        var nord = localStorage[WINDOWSMNG.wsname + 'nord'] || 0;
        nord++;
        localStorage[WINDOWSMNG.wsname + 'nord'] = nord;
        if (isChange) {
          doUpdate(order, nord);
        } else {
          var exs = formData.exchange,
              secObj = formData.secObj

          if (secObj && secObj[22] && secObj[48]) {
            doSend(secObj, nord);
          } else {
            reject(['', 'FIX Server ', 'Security info unknown for current symbol/exchange']);
          }
        }
      }

      function doSend(sec, nord) {
        var nordId = nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate();
        var msg = {
          35: 'D',
          //   21:viewModel.get('handlInst'),//21
          55: record.Symbol,//55
          11: nordId,
          54: formData.buyOrSell == 'B' ? 1 : 2,//54
          59: formData.tif,//59
          40: formData.type,//40
          60: top.service.FixWSClient.getUTCTimeStamp(),
          44: formData.price,//$("#ow_price-inputEl").val(),//44
          15: sec[15],//'EUR',
          22: sec[22],//4,
          48: sec[48],//'NL0000238301',
          583: formData.portfolioId,


          //  100: sec.exchange,//exs,//'XTRA',
          528: 'A',
          //   386:0,
          //    110:0,
          //    111:0,
          38: formData.volume//$("#ow_vol-inputEl").val()//38,

        }
        if (formData.note) {
          msg[58]=formData.note;
        }
        var fix = CONTROLLER.fix.getSession(secObj.server);
        if (fix && fix.connected) {
          fix.send(msg);
          resolve({11:nordId});
        } else {
          reject(['', 'FIX Server ' + fix.sessionName, 'Error in connection establishment'])
        }

//8=FIX.4.49=13135=D34=2949=QFIX52=20190325-09:31:35.11456=IEXSIM11=30022=838=100040=244=5048=SOFT54=155=SOFT60=20190325-10:27:13.23110=028'
//8=FIX.4.49=14635=G34=4049=QFIX52=20190325-09:36:44.09256=IEXSIM11=30122=838=100040=241=30044=5048=SOFT54=255=SOFT58=TEST60=20190325-10:34:28.38210=086
      }

      function doUpdate(order, nord) {
        var nordId =  nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate();
        var msg = {
          35: 'G',

          11: nordId,
          22: order[22],
          38: formData.volume,//$("#ow_vol-inputEl").val()//38,
          40: order[40],
          41: order[11],
          44: formData.price,//$("#ow_price-inputEl").val(),//44
          55: order[55],
          15: order[15],
          48: order[48],
          54: order[54],
          60: top.service.FixWSClient.getUTCTimeStamp(),
          583: formData.portfolioId

        };
        if (formData.note) {
          msg[58]=formData.note;
        }
        var fixWS = CONTROLLER.fix.getSession({senderCompID: order[56], targetCompID: order[49]});//inverse 49 56
        if (fixWS) {
          if (fixWS.connected) {
            fixWS.send(msg);
            resolve();
          } else {
            reject(['', 'FIX Server ' + fixWS.sessionName, 'Error in connection establishment']);
          }
        } else {
          reject(['', 'FIX Server', 'Can\'t find FIX server']);
        }
      }

    })
  },

  closeTrade: function(portfolioId, portfolioConentRow) {
    console.log('portfolioConentRow', portfolioConentRow);
    var me = this,
        symbol = portfolioConentRow.underlying;
    top.tools.Util.request('https://api.iextrading.com/1.0/stock/' + symbol + '/quote').then(
        function (request) {
          var json = '';
          try {
            symbolPrices = JSON.parse(request.currentTarget.response)
            console.log(symbolPrices)
            console.log(json);
            var formData = {
              portfolioId: portfolioId,
              type: portfolioConentRow.type,
              buyOrSell: portfolioConentRow.marketValue < 0 ? 'B' : 'S',
              price: portfolioConentRow.marketValue < 0 ? symbolPrices.iexAskPrice : symbolPrices.iexBidPrice,
              volume: Math.abs(portfolioConentRow.marketValue),
              fee: portfolioConentRow.fee
            }
            console.log(formData)
            me.send(true, false, formData , {
              symbol: symbol,
              currency: portfolioConentRow.currency || 'USD'
            }).then(
                function(data){
                  //if (me.isPS) {
                    if (!Array.isArray(data)) {
                      CONTROLLER.showNotification('', 'Problem', 'Order is not sended\n ' + top.tools.Util.getAttr('msg',data));
                    }
                  //<response cmd="ADD_TRADE" status="-1" messageId="11" msg="Trade: invalid price"
                  //}
                },
                function(errAr){
                  CONTROLLER.showNotification(errAr[0], errAr[1], errAr[2], 5000);
                });
          } catch(err){
            console.log(err);
            CONTROLLER.showNotification('', 'Problem', 'Trade operation with api.iextrading.com is failed', 5000);

          }
        }, function () {
          CONTROLLER.showNotification('', 'Problem', 'Trade operation with api.iextrading.com is failed', 5000);
        })

  }

})
/*
portfolioConentRow {position_id: 624, type: 1, name: "Alcoa Corporation", underlying: "AA",
contract: "Spot", …}
OrderService.js:135 {symbol: "AA", companyName: "Alcoa Corporation", primaryExchange: "New York Stock Exchange", sector: "Basic Materials", calculationPrice: "tops", …}
*/
