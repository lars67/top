/*
 Initial Fill grid by current record{Bid:, Offer:, Last:}
 */
fillGrid: function() {
  if(this.closed){
    return;
  }
  var me = this, row, add, strikePrice, lastStrikePrice, needCalc, lastExpDate, prevContractType, interval =[],
      rows = [],
      volatility = me.lookupReference('volatility').getValue()/100,
      yield = me.lookupReference('yield').getValue()/100;
  me.inputData = {sigma:volatility, r:yield };
 me.setPriceValues.call(me, me.record);

  function subsribeOnOptionPrice(contract, callbackSubs) {
    var BOL = ["Bid", "Last","Offer", "BidSize", "OfferSize", "OpenInterest"];
    function renameChanges(changes) {
      for(var j=0; j< 5; j++){
        var nm = BOL[j];
        if (changes[nm]){
          changes[nm+"p"] = changes[nm];
          delete changes[nm];
        }
      }
    }
    if (!contract.PKid) {
      callbackSubs();
      return;
    }
    var rowIndex = contract.rowIndex,
        contractType = contract.ContractType;
    var	r = me.view.store.getAt(rowIndex);
    if (!r) {
      callbackSubs();
      return;
    }
    WINDOWSMNG.serverService.sendCommand("LOAD_REALTIME_SYMBOL_DATA", {ContractID:contract.PKid}, {one:true, decode:true, handler:function(data){
//$$$new				WINDOWSMNG.serverService.sendCommand("LOAD_REALTIME_SYMBOL_DATA", {Symbol:contract.Symbol, Gate:contract.Gate}, {one:true, decode:true, handler:function(data){
      if (data.length > 0 && !me.closed) {
        var changes = {Bid: data[0].Bid, Offer:data[0].Offer, Last:data[0].Last, OpenInterest:data[0].OpenInterest };

        if (contractType == 5) {
          renameChanges(changes);
        }
        me.updateGridRow(r, changes)
        if (r.data.strikePrice) {
          me.calcVolatilityRow(r, changes, function(){
            callbackSubs();
          });
        } else {
          callbackSubs();
        }
        var ido =  WINDOWSMNG.serverService.sendCommand("SUBSCRIBE_TO_REALTIME_SYMBOL_DATA",
            {contractId:contract.PKid}, {decode:true, handler:function (recChanged) {
              if (me.view && recChanged.length > 0 && !me.stopReciving) {
                _.each(recChanged, function(changes){
                  if (changes.Bid || changes.Offer || changes.Last || changes.Own || changes.OpenInterest) {
                    if (contractType == 5) {
                      renameChanges(changes);
                    }
                    //me.bufferedUpdateRows[rowIndex] = Ext.apply(me.bufferedUpdateRows[rowIndex] || {}, changes);//$$$$$$

                    me.updateGridRow(r, changes)
                    if (r.data.strikePrice)me.calcVolatilityRow(r, changes);

                  }
                });
              }
            }});
        me.requestIds.push(ido);
      }
    }})
  };




  Ext.each(me.contractData, function(rec, ind){
    add = false;
    needCalc = false;

    if (ind == 0) {
      row = {Bid: me.record.Bid, Offer: me.record.Offer, Last : me.record.Last, theor:me.record[me.baseValue],
        Info: rec.Name, Own:me.record.Own, ContractType:1, OpenInterest: me.record.OpenInterest //|| "0"
      };
      add= true;
    } else {
      strikePrice = parseFloat(rec.StrikePrice);
      row.ContractType=rec.ContractType;
      if (rec.ContractType == 3) {//Future
        needCalc = false;
        row.Info =  rec.ExpirationDate + " Future";
        lastExpDate = rec.ExpirationDate;
        add = true;
        if (interval.length > 0){
          me.expirationDatesInterval.push([interval[0], rows.length-1]);
          me.expirationDates.push(rec.ExpirationDate);
          interval=[];
        }

      } else {
        if (rec.ExpirationDate){
          if (!lastExpDate){
            lastExpDate = rec.ExpirationDate;
            interval=[];
          } else if (lastExpDate && lastExpDate!=rec.ExpirationDate && prevContractType != 3 && rec.ContractType !=3){
            if (interval.length > 0){
              me.expirationDatesInterval.push([interval[0], rows.length-1]);
              me.expirationDates.push(lastExpDate);
              interval=[];
            }
            lastExpDate = rec.ExpirationDate;
            if (rows.length> 0) {
              rows.push({Info: lastExpDate, ContractType:0});
            }
          }
        }
      }
      if (rec.ContractType == 4) {//Call
        row.Info = setInfo(rec);
        needCalc = true;
        if (strikePrice < minStrikePrice) minStrikePrice = strikePrice
        if (strikePrice > maxStrikePrice) maxStrikePrice = strikePrice
      } else if (rec.ContractType == 5) {//Put
        needCalc = true;
        if (strikePrice < minStrikePrice) minStrikePrice = strikePrice
        if (strikePrice > maxStrikePrice) maxStrikePrice = strikePrice
      }

      if (lastStrikePrice == strikePrice && (prevContractType == 4 || prevContractType == 5)) {
        add = true;
        if(interval.length==0) interval.push(rows.length);
      }
      lastStrikePrice = strikePrice;
      prevContractType = rec.ContractType;
    }

    rec.rowIndex = rows.length;
    if(add) {
      row.rowIndex = rec.rowIndex;
      if (needCalc) {
        hasCalc = true;
        var inputData = {};
        Ext.apply(inputData, me.inputData);
        inputData.K = strikePrice;
        var expDate = Date.parse(rec.ExpirationDate);
        inputData.time = me.daydiff(me.today, expDate)/365;
        inputData.dividends = me.getDividendsForExpirationDate(expDate)
        row.strikePrice = parseFloat(strikePrice);
        row.ExpirationDate = rec.ExpirationDate;
        row.time = inputData.time;
        inputData.prices = me.priceValues;

        me.calc(inputData, row, function() {
          if (me.view && me.pool.pendingJobs.length==0 && me.pool.idleThreads.length ==me.pool.size-1){//} && me.requestCount==me.responseCount){
            me.view.store.loadData(rows);
            checkShowChart();
            var subj = 1, notFired = true;
            for(var j=1;j<me.contractData.length;j++){
              console.log(">>> j=%d subj=%d", j, subj);
              subsribeOnOptionPrice(me.contractData[j], function(){
                subj++;
                console.log("<<< j=%d subj=%d len=%d reqLen=%d", j, subj, me.contractData.length, me.requestIds.length);
                if (notFired && subj > me.requestIds.length) {
                  notFired = false;
                  console.log("$$$ send volatilityChartInit");
                  me.fireEvent('volatilityChartInit', me);
                }
              });
            }
            me.repaintInfoCell();
          }
        });
      }
      rows.push(row)
      row={Bid:'',	Last:'',	Offer:'', OpenInerest:0, Bidp:0,	Lastp:0,	Offerp:0, OpenInerestp:0 }

    }


  });
  if (!hasCalc) { //only future
    me.getView().store.loadData(rows);
    checkShowChart();
    me.repaintInfoCell();
  }
  if (interval.length > 0){
    me.expirationDatesInterval.push([interval[0], rows.length-1]);
    me.expirationDates.push(lastExpDate);
  }
  me.expirationDatesOptimal = {};
  var dd = Math.abs(maxStrikePrice - minStrikePrice);
  if (maxStrikePrice > 0 && dd>0) {
    me.mami =   7*(minStrikePrice+maxStrikePrice)/dd
  } else {
    me.mami = 35;
  }

  function checkShowChart(){
    if (me.view.showSmileChart){
      me.view.showSmileChart = false;
      me.showChart();
    }
  }
},