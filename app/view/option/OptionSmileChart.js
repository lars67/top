Ext.define("top.view.option.OptionSmileChart", {
  extend:'Ext.Panel',
  alias:'widget.optionsmilechart',
  autoShow:true,
  chartOptions:{},
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },

  initComponent: function() {
    var me = this;
    this.mixins.basewindow.setWinConfig({
      iconCls:'icon-chart_line',
      width:500,
      height:500,
      animCollapse:false,
      title:'Options Chart',
      border:false,
      layout:'fit',
      layoutable:true,
      isWindowed:true,
      showLoading:false,//this.record != null,
      isShowTooltip:true,
      needSnapshot:false
    });

      var interval=[], valuesPut=[], valuesCall=[], categories=[], values=[];
      var me = this;
      me.switching = true;
      me.pool = new ThreadPool(2);
      me.chartContainerName = "ch_"+me.id;
      me.currentInterval = 0;
      me.showPoints = true;
  /*    me.expirationsCombo = Ext.create('Ext.form.field.ComboBox',	{
        fieldLabel: 'Expiration Dates',
        queryMode: 'local',
        reference: 'symbols',

        //value: me.option.expirationDatesAll[0],
        store : me.option.expirationDatesAll,
        listeners: {
          select: function(combo, records, eOpts ){
            me.option.usedExpirations = me.option.expirationDatesAll.indexOf(combo.value);
            me.option.recalc.call(me.option);
          }//,

        }
      });
      me.setCombo = function(skip) {
        if (!skip) {
          me.expirationsCombo.setStore(me.option.expirationDatesAll);
        }
        var selInd = 0;
        if (!_.isArray(me.option.usedExpirations)) {
          if (me.option.usedExpirations>0) {
            if (me.option.usedExpirations > me.option.expirationDatesAll.length) {
              me.option.usedExpirations = me.option.expirationDatesAll.length -1;
            } else {
              selInd = me.option.usedExpirations
            }
          }
        }

        me.expirationsCombo.setValue(me.option.expirationDatesAll[selInd]);
      }*/

      me.cbShowPoints = Ext.create('Ext.form.field.Checkbox', {
        fieldLabel  : '',
        boxLabel:'Show prices',
        margin: '0 10 0 20',
        checked: true,
        listeners: {
          change: function(chk){
            me.showPoints = chk.getValue();
            if	(me.showPoints) {
              me.chart.series[0].setData(values, false);
            }
            me.chart.series[0].setVisible(me.showPoints);

          }
        }
      });
     // me.setCombo(true);
      Ext.apply(this, {
        tbar:[ /*me.expirationsCombo,*/ me.cbShowPoints

        ],
        items: [
          {html:'<div id="' + this.chartContainerName + '" style="height: 800px; width:100%"></div>'}
        ]
      });




      me.stopTimer = function (){
        if (me.timerId)clearInterval(me.timerId);
        me.timerId =0;
      }

      me.drawSeries = function(values, appr) {
        //console.log('+++redraw');

        me.chart.series[0].setVisible(false);
        me.chart.series[1].setVisible(false);
        if (me.showPoints)
          me.chart.series[0].setData(values, false);
        //me.chart.series[0].isDirty = true;

        me.chart.series[1].setData(appr, false);
        //me.chart.series[1].isDirty = true;
        if (me.showPoints)
          me.chart.series[0].setVisible(true,false);
        me.chart.series[1].setVisible(true,false);
        me.chart.redraw();
        //console.log('/+++redraw');
      }

      me.startTimer = function (){
        if (me.timerId){
          return;
        }
        me.timerId = setInterval(function(){
          if (me.kchanges){
            me.doApprox( values, function(rez){
              me.drawSeries(values, rez);
            });
            me.kchanges= 0;
          }
        }, 250)



      }

      me.onSymbolClosed = function(changes){
        if (me.symbol){//} && me.symbol!=me.option.currentTab.symbol ){
          console.log('symbolClosed'+ me.symbol+" "+me.option.currentTab.symbol);
          me.switching =true;
          me.stopTimer();
         // me.drawSeries([],[]);
          me.symbol = "aaa";
          me.pool.pendingJobs.length = 0;
        }
      }

      me.onVolatilityChartInit =function(controller){
        console.log('volatilityChartInit '+ me.symbol+" "+me.option.currentTab.symbol);
        if ((me.symbol && me.symbol != me.option.currentTab.symbol) ||
            me.interval != controller.interval){
          me.switching = true;
          me.interval = controller.interval;
          me.stopTimer();
          startChart(true);
        }
        //me.setCombo();
      }


      me.onVolatilityChanged = function (rowIndex, changes){

        if (!me.chart || !me.chart.series || me.switching){
          return;
        }
        interval = [1, me.option.getView().store.getCount() - 1];//me.option.expirationDatesInterval[me.currentInterval];
        if (values.length > 0 && rowIndex >= interval[0]  && rowIndex<= interval[1]){
          var i = rowIndex - interval[0];

          if (hasValue(changes.put_theorva)) valuesPut[i]= parseFloat(changes.put_theorva);
          if (hasValue(changes.call_theorva)) valuesCall[i]= parseFloat(changes.call_theorva);
          if (hasValue(changes.put_theorvb)) valuesBPut[i]= parseFloat(changes.put_theorvb);
          if (hasValue(changes.call_theorvb)) valuesBCall[i]= parseFloat(changes.call_theorvb);
          var  k= 0, v=0; //p = me.chart.series[0].data[i],
          if (valuesPut[i])	{ k++; v+=valuesPut[i]}
          if (valuesCall[i])	{ k++; v+=valuesCall[i]}
          if (valuesBPut[i])	{ k++; v+=valuesBPut[i]}
          if (valuesBCall[i])	{ k++; v+=valuesBCall[i]}
          if (k>1) {
            v = v/k;
          }
          if(v ){//&& p) {
            if (k== 0 || v==0) v= undefined;
            //console.log('volatilityChanged   k=%d row=%d, %j', me.kchanges, rowIndex, changes);
            //p.update(v, false, false);
            values[i].y =v;
            me.kchanges++;
          }
        }
      }

      me.unsubscribe = function() {
        me.option.un('symbolClosed', me.onSymbolClosed);
        me.option.un('volatilityChartInit', me.onVolatilityChartInit);
        me.option.un('volatilityChanged', me.onVolatilityChanged);
      }

      if (me.option) {
        //if (categories.length > 0){ //$12.04
        startChart();
        // }
        console.log("%j %j %j",categories,valuesCall, valuesPut);

        me.option.on('symbolClosed', me.onSymbolClosed);

        me.option.on('volatilityChartInit', me.onVolatilityChartInit);

        me.option.on('volatilityChanged', me.onVolatilityChanged);



      }


      this.callParent(arguments);
      setTimeout(function(){
        me.cbShowPoints.inputEl.setStyle("marginTop", "8px");
        console.log('volatilityChart Start '+ me.symbol+" "+me.option.currentTab.symbol);
        me.doApprox( values, function(rez){
          me.createChart(values, rez);
        });
        me.up('window').dd.on('dragend', function(){
          if (me.chart) {
            //me.kchanges++;
            me.setChartSize(me.chart, me.sizes[0], me.sizes[1])
          }
        });
        me.startTimer();



      }, 100);

      function hasValue (v) {
        return v && v!='0.00';
      }
      function addValue (v, values) {
        v = parseFloat(v) || 0;
        values.push(v);
        return v;
      }
      function startChart(update){
        me.kchanges= 0;
        var  v,	store =  me.option.getView().store,
            interval =  [1, store.getCount() - 1];//me.option.expirationDatesInterval[me.currentInterval];
        valuesPut=[];
        valuesCall=[];
        valuesBPut=[];
        valuesBCall=[];
        categories=[]; values=[];
        me.symbol=me.option.currentTab.symbol;
        if (!interval || interval.length ==0) {
          return;
        }
        console.log('startChart '+me.symbol+" "+interval[0]+":"+interval[1]+" update="+update);
        for (var j=interval[0]; j <= interval[1]; j++) {
          var r = store.getAt(j),
              k= 0, v = 0
          if (r && r.data.strike) {
            categories.push(r.data.strike);
            if (hasValue(r.data.put_theorva))	{ k++; v+=addValue(r.data.put_theorva, valuesPut)}
            if (hasValue(r.data.call_theorva)) { k++; v+=addValue(r.data.call_theorva,  valuesCall)}
            if (hasValue(r.data.put_theorvb))	{ k++; v+=addValue(r.data.put_theorvb, valuesBPut)}
            if (hasValue(r.data.call_theorvb)) { k++; v+=addValue(r.data.call_theorvb, valuesBCall)}
            if (k>1) {
              v = v/k;
            }
            if (k===0 || v===0) v= undefined;
            values.push({x:r.data.strike, y:v});

          }
        }
        if (update){
          me.kchanges= 0;
          console.log('approx chart %j', values);
          me.chart.setTitle({text: me.symbol});
          me.doApprox( values, function(rez){
            /*me.chart.series[0].setData(values, false);
             me.chart.series[1].setData(rez, false);
             me.chart.redraw();*/
            me.drawSeries(values, rez);
            me.switching = false;
          });
          me.startTimer();
        } else {
          me.switching = false;
        }
        console.log('/startChart ');
      };


      me.on('resize', function (view, width, height, oldWidth, oldHeight) {
        me.setChartSize(me.chart, width, height-28);
        me.sizes = [width, height-28];
      }, this);

      me.setChartSize = function (chart, w, h) {
        if (me.chart) {
          me.chart.setSize(w, h, false);
          me.chart.redraw();
        }
      }

      me.createChart = function( values, approximations){
        _.each(approximations, function(a){
          if (a.y  === undefined ){
            a.y = null;
          }

        });
        var //rlTheme = Highcharts.theme.rl,
            clrP = 'black', //rlTheme  && rlTheme.custom ? rlTheme.custom.pointsChartColor || 'black' : 'black' ,
            clrA = 'red', //rlTheme  && rlTheme.custom ? rlTheme.custom.approxChartColor || 'red' : 'red' ,

            options= {
              credits : {
                enabled : false
              },
              chart:{
                animation: true
              },
              title: {
                text: me.symbol
              },
              yAxis: {
                title: {
                  text: STRINGS.get('volatility')
                },
                labels: {
                  format: '{value:.2f}'
                }//,
                //min:0
              },
              xAxis: {
                title: {
                  text: STRINGS.get('strikePrice')
                }
              },
              exporting:{
                enabled:false
              },
              plotOptions: {},

              series: [{
                showInLegend: false,
                color:  clrP,
                type: 'scatter',
                name:me.option.currentTab.symbol,
                tooltip : {
                  pointFormat: STRINGS.get('combinedIV')+': <b>{point.y}</b>',
                  valueSuffix: '',
                  valueDecimals:2
                },
                data:values
              },
                {
                  //connectNulls:true,
                  showInLegend: false,
                  marker : {
                    enabled : false
                  },
                  tooltip : {
                    pointFormat: STRINGS.get('combinedCurve') +': <b>{point.y}</b>',
                    valueSuffix: '',
                    valueDecimals:2
                  },

                  lineWidth:2,
                  color: clrA,
                  type: 'spline',
                  name:'approximation',
                  data:approximations
                }
              ]
            };
       /* if (rlTheme && rlTheme.options){
          Ext.apply(options, rlTheme.options);
        }*/

        options.chart.renderTo =me.chartContainerName;
        me.chart = new Highcharts.Chart(options);
        console.log('--new Highcharts.Chart(options)');
        me.setChartSize(me.chart, me.sizes[0], me.sizes[1]);
      }





  },



//////////////////////////////////
  doApprox : function(data, callback) {
    var me = this;
    //console.log("$$$ doApprox");
    me.pool.run(me.approx, data)
        .done(function(result) {
          //console.log("$$$ doApprox done");
          _.each(result, function(r){
            if (r.y  === undefined ){
              r.y = null;
            }

          });
          callback(result);
        });
    //	me.approx(data, callback);
  },

  approx: function(data, done) {

    function gaussianElimination(a, o) {
      var i = 0, j = 0, k = 0, maxrow = 0, tmp = 0, n = a.length - 1, x = new Array(o);
      for (i = 0; i < n; i++) {
        maxrow = i;
        for (j = i + 1; j < n; j++) {
          if (Math.abs(a[i][j]) > Math.abs(a[i][maxrow]))
            maxrow = j;
        }
        for (k = i; k < n + 1; k++) {
          tmp = a[k][i];
          a[k][i] = a[k][maxrow];
          a[k][maxrow] = tmp;
        }
        for (j = i + 1; j < n; j++) {
          for (k = n; k >= i; k--) {
            a[k][j] -= a[k][i] * a[i][j] / a[i][i];
          }
        }
      }
      for (j = n - 1; j >= 0; j--) {
        tmp = 0;
        for (k = j + 1; k < n; k++)
          tmp += a[k][j] * x[k];
        x[j] = (a[n][j] - tmp) / a[j][j];
      }
      return (x);
    };




    function polynomial(data, order) {
      if(typeof order == 'undefined'){
        order = 2;
      }
      var lhs = [], rhs = [], results = [], a = 0, b = 0, i = 0, k = order + 1;

      for (; i < k; i++) {
        for (var l = 0, len = data.length; l < len; l++) {
          if (data[l].y) {
            a += Math.pow(data[l].x, i) * data[l].y;
          }
        }
        lhs.push(a), a = 0;
        var c = [];
        for (var j = 0; j < k; j++) {
          for (var l = 0, len = data.length; l < len; l++) {
            if (data[l].y) {
              b += Math.pow(data[l].x, i + j);
            }
          }
          c.push(b), b = 0;
        }
        rhs.push(c);
      }
      rhs.push(lhs);

      var equation = gaussianElimination(rhs, k);

      for (var i = 0, len = data.length; i < len; i++) {
        var answer = 0;
        for (var w = 0; w < equation.length; w++) {
          answer += equation[w] * Math.pow(data[i].x, w);
        }
        results.push({x:data[i].x, y :answer <= 0 ? undefined : answer});
      }

      var string = 'y = ';

      /*for(var i = equation.length-1; i >= 0; i--){
       if(i > 1) string += Math.round(equation[i]*100) / 100 + 'x^' + i + ' + ';
       else if (i == 1) string += Math.round(equation[i]*100) / 100 + 'x' + ' + ';
       else string += Math.round(equation[i]*100) / 100;
       }*/

      return results;//{equation: equation, points: results};
    }
    done(polynomial(data, 3));
  },

  onCloseWin:function () {
    var me = this;
    me.stopTimer();
    me.unsubscribe();
    me.option.closeSmileChart.call(me.option);
    me.pool.terminateAll();
  }

});

