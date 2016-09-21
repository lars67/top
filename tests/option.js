//http://www.calkoo.com/?lang=3&page=29
//http://www.soarcorp.com/black_scholes_calculator.jsp
//http://www.math.drexel.edu/~pg/fin/VanillaCalculator.html


describe("Option tests", function() {
  var top, win, calcResult;
  var percent = 0.03;
  this.timeout(30000);

  before(function (done) {
    document.getElementById('top_frame').onload = function () {
      //alert('myframe is loaded');
      setTimeout(function () {
        //top.WINDOWSMNG.currentScreen.wins[0].items.items[0].controller:
        top = window.frames[0].frameElement.contentWindow;
        win = top.WINDOWSMNG.createOneWindow('top.view.option.Option');
        if (win.active) {
          done();
        } else {
          win.on('show', function () {
            done();
          });
        }
      }, 5000);
    };
  });

  function comparePercent(val, trg){
    var del = Math.abs(trg * percent);
    //  chai.expect(parseFloat(val)).to.be.within(trg - del, trg + del);
    chai.expect(val).gt(trg - del).lt(trg + del);
  }

  function calculate(win, inputData, done) {
    var controller = win.items.items[0].controller;
    var bs = controller.BS(inputData, function(rez) {
      done(rez);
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
      calculate(win, inputData, function(rez){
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
      calculate(win, inputData, function (rez) {
        console.log('%j', rez)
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
    it("Compare Call", function () {
      comparePercent(calcResult[0], 51.02);
    })

    it("Compare Put", function () {
      comparePercent(calcResult[1], 36.81);
    })

  });

})

