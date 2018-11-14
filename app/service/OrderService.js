Ext.define('top.service.OrderService', {

  send: function(
      isPS,
      isChange,
      formData,
      record,
      irder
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
          var idh = CONTROLLER.getPSService().sendCommand('Add_TRADE', {
            PORTFOLIO_ID: formData.portfolioId,
            TYPE: formData.type,
            SYMBOL: record.Symbol || record.symbol,
            CURRENCY: record.Currency || 'USD',// || portfolio.currency,
            SIDE: formData.buyOrSell,
            PRICE: formData.price,
            VOLUME: formData.volume,
            FEE: formData.fee
          }, {
            one: true,
            handler: function (data, id, rez) {
              resolve(data, rez)
            }
          });
          if (idh < 0) {
            reject(['', 'PS Server ', 'Trade is not sent.']);

          }
      } else {
        var nord = localStorage[WINDOWSMNG.wsname + 'nord'] || 0;
        nord++;
        localStorage[WINDOWSMNG.wsname + 'nord'] = nord;
        if (isChange) {
          doUpdate(order);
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
        var msg = {
          35: 'D',
          //   21:viewModel.get('handlInst'),//21
          55: record.Symbol,//55
          11: nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate(),
          54: formData.buyOrSell == 'B' ? 1 : 2,//54
          59: formData.tif,//59
          40: formData.type,//40
          60: top.service.FixWSClient.getUTCTimeStamp(),
          44: formData.price,//$("#ow_price-inputEl").val(),//44
          15: sec[15],//'EUR',
          22: sec[22],//4,
          48: sec[48],//'NL0000238301',
          100: sec.exchange,//exs,//'XTRA',
          528: 'A',
          //   386:0,
          //    110:0,
          //    111:0,
          38: formData.volume//$("#ow_vol-inputEl").val()//38,

        }
        var fix = CONTROLLER.fix.getSession(secObj.server);
        if (fix && fix.connected) {
          fix.send(msg);
          resolve();
        } else {
          reject('', 'FIX Server ' + fix.sessionName, 'Error in connection establishment')
        }
      }

      function doUpdate(order, nord) {
        var msg = {
          35: 'G',
          11: nord + "_" + (1 + dt.getMonth()) + "_" + dt.getDate(),
          15: order[15],
          22: order[22],
          40: order[40],
          41: order[11],
          48: order[48],
          54: order[54],
          55: order[55],
          60: top.service.FixWSClient.getUTCTimeStamp(),
          100: order[30],
          44: formData.price,//$("#ow_price-inputEl").val(),//44
          38: formData.volume//$("#ow_vol-inputEl").val()//38,
        };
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
  }
})