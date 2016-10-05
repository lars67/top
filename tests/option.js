//http://www.calkoo.com/?lang=3&page=29
//http://www.soarcorp.com/black_scholes_calculator.jsp
//http://www.math.drexel.edu/~pg/fin/VanillaCalculator.html


describe("Option tests", function() {
  var top, win, calcResult, controller;
  var tempDelay;
  var percent = 0.03;
  var gridRows;
  this.timeout(300000);

  before(function (done) {
    document.getElementById('top_frame').onload = function () {
      //alert('myframe is loaded');
      setTimeout(function () {
        //top.WINDOWSMNG.currentScreen.wins[0].items.items[0].controller:
        top = window.frames[0].frameElement.contentWindow;
        win = top.WINDOWSMNG.getWindowByType(('top.view.option.Option'))
        if(win) {
          win.close();
        }

        setTimeout( function(){
          win = top.WINDOWSMNG.createOneWindow('top.view.option.Option');
          if (win.active) {
            done();
          } else {
            win.on('show', function () {
              done();
            });
          }
        }, 100);
      }, 5000);
    };
  });

  function comparePercent(val, trg){
    var del = Math.abs(trg * percent);
    //  chai.expect(parseFloat(val)).to.be.within(trg - del, trg + del);
    chai.expect(val).gt(trg - del).lt(trg + del);
  }

  function calculate(inputData, done) {
    var bs = controller.BS(inputData, function(rez) {
      done(rez);
    })
  }

  function getDif(r1, r2) {
    return _.omit(r1, function(v, k) {
      return r2[k] === v;
    })
  }

  describe("Black Scholes Calculations", function() {

    var inputData = {
      K: 50,
      prices: [{field: "Ask",  greeks: true,  price: 50}],
      r: 0.1,
      sigma: 0.3,
      time: 0.5,
    }



    before(function (done) {
      controller = win.items.items[0].controller;
      calculate(inputData, function(rez){
        console.log('%j', rez)
        calcResult = rez[0];
        done();
      })

    });


    it("Correct calculation structure in the calculation result ", function(){
      //compare with http://www.math.drexel.edu/~pg/fin/VanillaCalculator.html
      assert.isDefined(calcResult);
      assert.isObject(calcResult);
      assert.isDefined(calcResult.call);
      assert.isDefined(calcResult.put);
      assert.isObject(calcResult.call);
      assert.isObject(calcResult.put);
    });

    it("Compare Call Price", function () {
      comparePercent(calcResult['call'].price, 5.453);
    })

    it("Compare Put Price", function () {
      comparePercent(calcResult['put'].price, 3.015);
    })

    it("Compare Call Delta", function () {
      comparePercent(calcResult['call'].delta, 0.634);
    })

    it("Compare Put Delta", function () {
      comparePercent(calcResult['put'].delta, -0.366);
    })

    it("Compare Call Gamma", function () {
      comparePercent(calcResult['call'].gamma, 0.035);
    })

    it("Compare Put Gamma", function () {
      comparePercent(calcResult['put'].gamma, 0.035);
    })

    it("Compare Call Vega", function () {
      comparePercent(calcResult['call'].vega, 13.305);
    })

    it("Compare Put Vega", function () {
      comparePercent(calcResult['put'].vega, 13.305);
    })

    it("Compare Call Theta", function () {
      comparePercent(calcResult['call'].theta, -6.615);
    })

    it("Compare Put Theta", function () {
      comparePercent(calcResult['put'].theta, -1.859);
    })

  });

  describe("Implied Volatility Calculations (http://www.option-price.com/implied-volatility.php)", function() {

    var inputData = {
      K: 100,//strike
      prices: [
        { price: 98, option_price: 5, volatility: true, isCall: true},
        {price: 98, option_price: 5, volatility: true, isCall: false}],
      r: 0.05,
      sigma: 0,
      time: 30 / 366
    }

    before(function (done) {
      calcResult = undefined;
      calculate(inputData, function (rez) {
        calcResult = rez;
        done();
      })
    });

    it("Correct calculatiuon structure in the calculation result ", function(){
      //compare with http://www.option-price.com/implied-volatility.php
      assert.isDefined(calcResult);
      assert.isArray(calcResult);
      assert.lengthOf(calcResult, 2)

    });
    it("Compare Call Volatility Calculations", function () {
      comparePercent(calcResult[0], 51.02);
    })

    it("Compare Put Volatility Calculations", function () {
      comparePercent(calcResult[1], 36.81);
    })

  });

 describe("Options Data from YAHOO", function() {
    var promice2;
    before(function(){
      controller = win.items.items[0].controller;
    });
    it("Retrieve Options Data from YAHOO for symbol INTC as array. ", function(done){
      controller.on('optionData', function onSymbol(rows){
          controller.ds.stop(true);
          controller.un('optionData', onSymbol);
          assert.isDefined(rows);
          assert.isArray(rows);
          chai.expect(rows.length).gt(1);
          gridRows = rows;
          done();
      })
      controller.requestData('INTC');
    });

    it("IV.Emulate changes in the option CALL BID price and compare value in the grid cell call_theorvb", function(done){
      var optBuyCall;
        setTimeout(function() {
          promice2 = new Promise(function (resolve, reject) {
            controller.on('actualGridInterval', function actualGridIntervalChange(rows, start){
              controller.un('actualGridInterval', actualGridIntervalChange);
              var i = optBuyCall - (start || 0);
              console.log("%j",getDif(rows[i], gridRows[optBuyCall]));
              var inputData = Object.assign({}, controller.inputData,
                {
                  K: gridRows[optBuyCall].strike,
                  time: controller.daydiff(controller.today, new Date(1000 * controller.ds.expirationDate)),
                  prices: [{ price: gridRows[0].call_bid, option_price: rows[i].call_bid, volatility: true, isCall: true}]});
              calculate(inputData,function(rez) {
                comparePercent(rows[i].call_theorvb, rez[0]);
                done();
                resolve();
              })
            })
          });
          var optCallBid = 0;
          gridRows.forEach(function(r, ind){
            if (ind > 0 && r.call_bid > 0 &&  r.put_bid > 0  && r.call_bid > 0 &&  r.put_bid > 0 ) {
              var v = Math.abs(parseFloat(r.call_theorvb));
              if (v > optCallBid) {
                optCallBid = v;
                optBuyCall = ind;
              }
            }
          });
          if (optBuyCall) {
            var v = parseFloat(gridRows[optBuyCall].call_bid);
            console.log('set changes gridRows[optBuyCall] %j',gridRows[optBuyCall]);
            var rowChanges =[['call_bid', v + 1, v]];
          //  controller.ds.applyChanges([{row:optBuyCall, strike: gridRows[optBuyCall].strike, data: rowChanges, oper: 'changes'}]);
          } else {
              done('skipped');
          }
        }, 1000)

    });

    /*it("IV.Emulate changes in the option PUT BID price. As result IV Bid must be changed", function(done){
      promice2.then(function() {
        controller.on('actualGridInterval', function actualGridIntervalChange(rows, start){
          console.log('IV.Emulate PUT');
          controller.un('actualGridInterval', actualGridIntervalChange);
          console.log("%j",getDif(rows[controller.optRow], gridRows[controller.optRow]));
          done();
        })
        var v = parseFloat(gridRows[1].put_bid) || 0;
        var rowChanges = [['put_bid', v + 1, v]];
        console.log('applyChanges');
        controller.ds.applyChanges([{row:1, strike: gridRows[controller.optRow].strike, data: rowChanges, oper: 'changes'}])
      })
    });*/

  });
/*
  describe("Check changes in the grid", function() {

    it("Value call_bid, call_ask in the grid row 1 must be changed to values 2 and 4, own to 3", function(done) {
      controller.on('actualGridInterval', function actualGridIntervalChange(rows, start) {
        controller.un('actualGridInterval', actualGridIntervalChange);
        var i = optBuyCall - (start || 0);
        chai.expect(rows[1].call_bid).eq(2);
        chai.expect(rows[1].call_ask).eq(4);
        chai.expect(rows[1].call_own).eq(3);
        done();
      });
      controller.ds.applyChanges([{row:1, oper: 'changes'
          [['call_bid', 1, gridRows[1].call_bid],
          ['call_ask', 2, gridRows[1].call_ask]]}]);
    });

   
  })*/


})

