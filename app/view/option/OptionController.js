Ext.define('top.view.option.OptionController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.option',
  requires: ['top.view.option.OptionSmileChart'],
  mixins: {
    tabhelper : 'top.mixins.TabHelper'
  },
  tabsName: 'optiontabs',
  renameTabToSymbol: true,

  getSnapshot:function () {
    var me = this,
        view = me.getView();
    if(view.columns.length<40) {
      console.log('------------------------------>>>>>>>>>>>>>>>>>>>'+view.columns.
              map(function(c){return c.dataIndex}).join(' '));
    }
    cols = top.tools.Util.prepareGridColumns(view.columns),
        cfg =         {
          tabs : me.view.tabs ,
          columns:cols,
          dynamic: me.dynamic,
          showSmileChart: !!me.smileChart,
        };
    if (cfg.showSmileChart){
      cfg.smileChart = {x: me.smileChart.x, y:me.smileChart.y, width: me.smileChart.width, height: me.smileChart.height};
    }
    return me.view.getSnapshot( cfg);
  },
  setOptionCSS: function () {
    var me = this;
    me.baseValue = me.viewparams.baseValue.indexOf('call_') === 0 ? me.viewparams.baseValue : 'call_bid';
    me.baseColor = me.viewparams.baseColor;
    me.colorScale = top.tools.Util.getColorScale(me.baseColor);
    var s = '.border-of-money, .market-grid-cell-arrow-up.border-of-money, .market-grid-cell-arrow-down.border-of-money {background-color:' + me.colorScale[20] +'!important; padding-right: 10px;}';
     s += Ext.String.format('.option-underlying-price, .market-grid-cell-arrow-up.option-underlying-price, .market-grid-cell-arrow-down.option-underlying-price'+
         '{color:#{0}; font-weight:{1}; background-color:#{2}; padding-right: 10px;}',
         me.viewparams.underlyingColor, me.viewparams.underlyingBold ? 'bold' : 'normal', me.viewparams.underlyingBkg);
    s += Ext.String.format('.out-of-money, .market-grid-cell-arrow-up.out-of-money, .market-grid-cell-arrow-down.out-of-money {' +
        'color:#{0}; font-weight:{1}; background-color:#{2}!important; padding-right: 10px;}',
        me.viewparams.outMoneyColor, me.viewparams.outMoneyBold ? 'bold' : 'normal', me.viewparams.outMoneyBkg);
    Ext.util.CSS.createStyleSheet(s);
  },
  init: function() {
    var me = this;
    me.today = Date.now();
    me.mixins.tabhelper.init(me);
    me.pool = new ThreadPool(3);
    me.pool2 = new ThreadPool(3);
    me.viewparams = SETTINGS.option;
    me.dbparamName = 'option';
    me.setOptionCSS();
    me.interval = me.viewparams.interval || 0;
    me.lookupReference('interval').store.loadData([
      {label:'All', value: 0},
      {label:'3', value: 3},
      {label:'5', value: 5},
      {label:'7', value: 7},
      {label:'10', value: 10},
      {label:'15', value: 10}]);
    me.lookupReference('interval').setValue(me.interval);

    me.ds = Ext.create('top.view.option.DS', {processCallback: function(changes){
      console.log("----->%j", changes);
      if (me.requestedData) {
        me.requestedData = false;
        me.view.setLoading(false);
        me.pricePrecision =  changes[0].call_bid && changes[0].call_bid.length > 1 ? changes[0].call_bid.split('.')[1].length : 2;
        me.priceFormat ='0,000.'+ '0'.repeat(me.pricePrecision);
        me.fireEvent('optionData', changes);
        me.fillGrid(changes, true);
        me.lookupReference('expirations').store.loadData(me.ds.expirationDates);
        me.lookupReference('expirations').setValue(me.ds.expirationDate);
       // me.calc();
      } else {
        if (changes && changes.length > 0) {
          if (me.filling) {
            me.accumulateChanges(changes);//accumulate changes
          } else {
            me.applyChanges(changes);
          }
        }

      }

    }});

    if (me.view.isWindowed) {
      WINDOWSMNG.on('marketgrid_row_change', me.marketgridRowChange, me);
      WINDOWSMNG.on('settings_option', me.settingsOptionChanged, me);
    }

    /* Ext.data.JsonP.request({

     url : 'https://query2.finance.yahoo.com/v7/finance/options/' + 'MSFT',
     params : {
     formatted:true,
     lang:'en-US',
     region:'US',
     date:'1472774400',
     straddle:true
     //&corsDomain=finance.yahoo.com
     },
     timeout:30000,
     success: function(result) {
     console.log("ok");
     //   callback(result);
     },
     failure: function(){
     console.log("not ok");
     // callback(null);
     }

     });*/


  },

  getArrowCss:function(delta, ani) {

    if (delta == 0)
      return 'market-grid-cell-blank';
    else if (delta < 0) {
      return 'market-grid-cell-arrow-down' + (ani ? ' market-grid-cell-down' : '');
    } else {
      return 'market-grid-cell-arrow-up' + (ani ? ' market-grid-cell-up' : '');
    }
  },

  prepareGrid:function(){
    var me = this, view = me.view,
    model = me.getViewModel(),
    columns = [];

    function isHidden(nm, ind) {
      if (me.view.columns) {
        if (_.isObject(me.view.columns[0])) {
          return ind < me.view.columns.length  ? me.view.columns[ind].hidden : true;
        } else {
          return  me.view.columns.indexOf(nm) < 0
        }
      } else {
        return  model.visibleColumns.indexOf(nm) < 0;
      }
    }

    function getFields(flds) {
      var flds = model.fields.map(function(f){
        return f.name || f.dataIndex;
      });
      return flds;
    }

    function getPutCallRenderer(nm) {
      //if (['call_theorva', 'call_theorvb', 'put_theorvb', 'put_theorva'].indexOf(nm) >=0) {
        return function (value, metaData, record, row, col, store, gridView) {
          var delta = 'delta_' +  nm;
          var isNewDelta = !!record.data['new_'+nm]
          delta = record.data.hasOwnProperty(delta) ? (record.data[delta] || 0 ): 0;
          var isCall = nm.indexOf('call_') == 0;
          if (isNewDelta) {
            delete record.data['new_'+nm];
          }
          if (row > 0 && (me.optRowIndex < row && isCall || me.optRowIndex > row && !isCall || me.optRowIndex == row )) {
            var cls = ''
            if (delta !=0){
              cls = me.getArrowCss(delta, isNewDelta);
            }
            metaData.tdCls = cls + (me.optRowIndex == row ? ' border-of-money' : ' out-of-money');
          } else {
            metaData.tdCls = me.getArrowCss(delta, isNewDelta);
          }
          return typeof(value) == "string" ? value  : Ext.util.Format.number(value, me.priceFormat);
        };

    }

    for (var j = 0; j < model.fields.length; j++) {
      var t = "string";
      var col = {
        text: model.fields[j].name,
        dataIndex: model.fields[j].dataIndex,
        hidden: isHidden(model.fields[j].dataIndex, j),
        type: t,
        align :'right',
        width: 85,
        sortable: false
      }
      //if (Ext.isObject(me.defaultColumnsProp[me.fields[j]]))
      //  Ext.apply(col, me.defaultColumnsProp[me.fields[j]]);
      //if (view.config.columns)
      //  Ext.apply(col, view.config.columns[j])
      //if (t == 'float' || t == 'int')
      //  col.align = 'right';
      //if(t == 'float') {
        if (col.dataIndex.indexOf('put') == 0 || col.dataIndex.indexOf('call') == 0){
          col.renderer = getPutCallRenderer(col.dataIndex);
        } else if (col.dataIndex == "strike") {
            col.renderer = function (value, metaData, record, row, col, store, gridView) {
              if (row > 0) {
                metaData.style =  "background-color:" + me.getInfoBkgColor(value);
                if (me.optRowIndex == row){
                  metaData.tdCls += 'atm-optimum';
                }
              }
          return value;
          };
        } else {
          col.renderer = function (value, metaData, record, row, col, store, gridView) {
            return value ? value : '';
          }
        }

        if (['call_bid', 'call_ask', 'call_lastPrice', 'put_bid', 'put_ask', 'put_lastPrice'].indexOf(col.dataIndex) >=0) {
          col.editor = {
            xtype: 'numberfield',
            allowBlank: false,
            minValue: 0,
            listeners: {
              change: function(view, newValue, oldValue, eOpts ) {
                me.priceChanged(view.name, newValue);
              }
              /*specialkey: function (field, e) {
                if (e.getKey() == e.ENTER) {
                  me.priceChanged(field.name, field.getValue());
                }
              },
              blur: function (field, e) {
                me.priceChanged(field.name, field.getValue());
              }*/
            }
          }
        }
      //}
      columns.push(col);
    }
    columns = top.tools.Util.setGridColumnsOrder(view.columns, columns);
    var putColumns = {text:'Put', columns:[]},
        callColumns = {text:'Call', columns:[]},
        all = [];
    columns.forEach(function(c){
      if (c.dataIndex.indexOf('put') == 0) {
        putColumns.columns.push(c);
        if (putColumns.columns.length == 1) {
          all.push(putColumns);
        }
      } else if (c.dataIndex.indexOf('call') == 0) {
        callColumns.columns.push(c);
        if (callColumns.columns.length == 1) {
          all.push(callColumns);
        }
      } else {
          all.push(c);
      }
    });
    view.columns = all;
    var modelName= 'optionModel' + Math.round(100000*Math.random());
    Ext.define(modelName, {
      extend:'Ext.data.Model', fields:getFields()
    });

    view.store = {
      model: modelName,
      data: [],
    };
    model.set('labelVolatility', STRINGS.get("volatility"));
    model.set('labelUnderlying', STRINGS.get("underlying"));
    model.set('labelYield', STRINGS.get("yield"));
    model.set('labelExpiration', STRINGS.get("expiration"));
    model.set('labelSettings', STRINGS.get("settings"));
    model.set('labelRoundATM', STRINGS.get("roundATM"));

  },



  priceChanged: function(fld, val){
    var me = this,
        c = {};
    c[fld] = val;
    if (me.editRowIdx == 0) {

      me.recalc({row:0, data:[[fld, val]]});
      //me.updateVolatilites(c);

    } else if (me.editRowIdx > 0) {
      var r = me.view.store.getAt(me.editRowIdx);
      me.calcVolatilityRow(r.data, c, false, me.editRowIdx).then( function(row) {
        me.view.getView().refreshNode(r);
        me.rows[me.editRowIdx][fld] = val;
      });
    }
  },

  lookupSymbolHandler:function (combo, record, eOpts) {
    var me = this;
    if (record.data){
      record.data.Symbol = record.data.symbol;
      me.record = me.view.record = record;
      me.requestData(record.data, null, true);
      combo.reset();
    }
  },


  beforequeryLookupSymbol:function(plan){
    plan.query = 'select * from html where url ="https://s.yimg.com/aq/autoc?query='+plan.query+'&callback=c&region=us&lang=en-US&page=1&start=0&limit=25"';
   // console.log('plan.query '+plan.query);

  },

  marketgridRowChange: function (rowObj, id) {
    var me = this;
    if (!me.view.up('window') || !me.view.up('window').isVisible()) {
      return;
    }
    if (me.currentTab.dynamic) {
      me.record = me.view.record = rowObj.record;
      me.requestData(me.record.Symbol, null, true);
    }else {
      me.masterSymbol = rowObj.record.Symbol;
    }
  },



  setDynamic:function(value, symbol){
    var me = this;
    me.currentTab.dynamic = value;

    if (value){
      if (me.masterRecord) {
        me.requestData(me.masterSymbol, null, true);
      }
    }
  },

  setTitle:function(){
    var me = this,
        w = me.view.up('window');
    if (w) {
      w.setTitle(STRINGS.get('optionWindow') + ' '+ ( me.record ? me.record.Symbol: ''));
    }
  },

  toggleOptionTab: function(container, button, pressed) {

    //console.log("User toggled the '" + button.text + "' button: " + (pressed ? 'on' : 'off'));
    if (pressed) {
      this.currentBtnTab = button;
      this.setTab(button.getText());
    } else {
      this.storeTab()
    }

  },
  clearGrid:function() { //for testing
    var me = this;
    if (me.view.symbol) {
      me.ds.stop();
      me.view.symbol = '';
      me.view.store.loadData([]);
      me.view.setLoading(false);
    }
  },
  setTab:function(tab) {
    var me = this;
    //tab - can be number - index in the me.tabs or
    if (typeof tab == 'string') {
      tab = _.findIndex(me.tabs, {name: tab});
    }

    me.storeTab();

    me.currentTab = me.tabs[tab];
    if (me.currentTab.record) {
      me.record = me.view.record = me.currentTab.record;
      me.view.symbol = me.currentTab.record.Symbol;
      me.requestData(me.view.record);
    } else if (me.currentTab.symbol){
      me.requestData(me.currentTab.symbol, me.currentTab.date);
    } else {
      me.record = me.view.record = me.currentTab.record;
      me.view.symbol = '';
      me.view.store.loadData([]);
      me.view.setLoading(false);
    }
    me.lookupReference('btnDynamic').setPressed(!!me.currentTab.dynamic);
  },

  storeTab: function(){
    var me = this;
    if (me.currentTab) {
      if (me.record){
        me.currentTab.record =  me.record;
        me.currentTab.symbol =  me.record.Symbol;

      }
      me.ds.stop();
      if (me.lookupReference('btnDynamic')) {
        me.currentTab.dynamic =  me.lookupReference('btnDynamic').pressed;
      }
    }
  },

  clear:function() {
    // this.storeTab();
    this.record = null;
    this.cleared = true;
  },

  getColumnMenu2: function (getColumnMenu) {
    return function(headerContainer) {
      var menuItems = [],
          i = 0,
          item,
          items = headerContainer.query('>gridcolumn[hideable]'),
          itemsLn = items.length,
          menuItem;
      for (; i < itemsLn; i++) {
        item = items[i];
        if (!item.isGroupHeader){
          menuItem = new Ext.menu.CheckItem({
            text: item.menuText || item.text,
            checked: !item.hidden,
            hideOnClick: false,
            headerId: item.id,
            menu: item.isGroupHeader ? getColumnMenu(item) : undefined,
            checkHandler: this.onColumnCheckChange,
            scope: this
          });

        } else{
          menuItem = new Ext.menu.Item({
            text: item.menuText || item.text,
            checked: true,
            hideOnClick: false,
            headerId: item.id,
            menu: item.isGroupHeader ? getColumnMenu(item) : undefined,
            scope: this
          });
        }
        menuItems.push(menuItem);
      }
      return menuItems;
    }
  },


  beforeRenderHandler: function(){
    var getColumnMenuOrig = this.view.columnManager.headerCt.getColumnMenu.bind(this.view.columnManager.headerCt);
     this.view.columnManager.headerCt.getColumnMenu = this.getColumnMenu2(getColumnMenuOrig)
         .bind(this.view.columnManager.headerCt);
  },

  renderHandler: function () {
    var me = this;
    me.setTab(0);

  },

  afterRenderHandler: function() {
    var me = this,
        menu = this.view.columnManager.headerCt.getMenu();
  },

  settingsOptionChanged: function() {
    this.setOptionCSS();
    this.recalc();
  },

  onCloseWin: function () {
    var me = this, view = me.getView();
    me.isStopped = true;
    me.ds.stop();
    if (me.view.isWindowed) {
      WINDOWSMNG.un('marketgrid_row_change', me.marketgridRowChange, me);
      WINDOWSMNG.on('settings_option', me.settingsOptionChanged, me);
    }
    if (me.smileChart) {
      me.smileChart.close();
    }
    me.pool.terminateAll();
    me.pool2.terminateAll();
  },

  requestData: function (record, date, checkName) {
    var me = this;
    if (typeof record  == 'string') {
      me.view.symbol = record;
    } else {
      me.record = record;
      me.view.symbol = record.Symbol;
    }
    var tab = _.find(me.tabs, {name: me.currentTab.name});
    if (!me.currentBtnTab){
      me.currentBtnTab =  me.findTab(tab.name)
    }
    if (checkName || !tab.symbol) {
      tab.name = me.checkNewName(me.view.symbol);
      tab.symbol = me.view.symbol;
    }
    if (date) {
      tab.date = date;
    }
    me.currentBtnTab.setText(tab.name);

    DB.getParam( me.dbparamName + "_" + tab.symbol).then(
        function (doc) {
      if (!me.closed){
        me.blocking = true;
        if (doc && doc.value && doc.value.data) {
          me.lookupReference('yield').setValue(doc.value.data.yield || me.viewparams.yield);
          me.lookupReference('volatility').setValue(doc.value.data.volatility || me.viewparams.volatility);
        } else {
          me.lookupReference('yield').setValue(me.viewparams.yield);
          me.lookupReference('volatility').setValue(me.viewparams.volatility);
        }
        me.blocking = false;
      }
    });

    me.view.setLoading(true);
    me.requestedData = true;
    me.setTitle();
    me.fireEvent('symbolClosed', me);
    me.ds.getData(tab.symbol, tab.date);


  },

  selectExpiration:function(combo, record, eOpts) {
    var me = this;

    me.requestData(me.currentTab.symbol, record.data.value);
  },

  saveVolatilityYield:function (){
    var key = Ext.String.format('{0}_{1}', this.dbparamName, this.currentTab.symbol),
        v = this.lookupReference('volatility').getValue(),
        y = this.lookupReference('yield').getValue(),
        obj ={volatility:v, yield:y};
    DB.setParam(key, {key:key, data:obj});
    return obj;
  },

  onChangeVolatility:function (){
    var obj = this.saveVolatilityYield();
    if (this.inputData) {
      this.inputData.sigma = obj.volatility/100;
      if (!this.blocking) {
        this.recalc();
      }
    }
  },

  onChangeYield:function (){
    var obj = this.saveVolatilityYield();
    if (this.inputData) {
      this.inputData.r = obj['yield']/100;
      if (!this.blocking) {
        this.recalc();
      }
    }
  },

  onSelectInterval:function(combo, record, eOpts) {
    var me = this;
    me.interval =  record.data.value;
    me.recalc(null, true);
  },

  checkShowChart: function(){
    var me = this;
    if (me.view.showSmileChart){
      me.view.showSmileChart = false;
      me.showChart();
    }
  },

  daydiff: function(first, second) {
   return  Math.max((second-first)/(1000*60*60*24), 0)/366;

  },

  actualizeGridInterval: function(rows, needClone, optRow){
    var me = this,
        rowChanged = optRow != me.optRow;
    me.optRow = optRow;
    console.log('actualizeGridInterval ' + rows.length + ' ' + needClone + ' ' + optRow+' '+rows.length);
    if (me.optRow > 0) {
      if (me.interval > 0) {
        var start = Math.max(me.optRow - me.interval, 1);
        me.optRowIndex = me.optRow > me.interval ? me.interval + 1 : me.optRow;
        var actualRows = [rows[0]].concat(rows.slice(start, me.optRow + me.interval + 1));
        me.fireEvent('actualGridInterval',actualRows, start);
        if (rowChanged || needClone) {
          me.view.store.loadData( me.cloneRows(actualRows));
        } else {
          me.view.store.each(function(r,i) {
            Ext.apply(r.data, actualRows[i]);
          });
          me.repaintGrid(actualRows);
        }
        me.gridInterval = [start, me.optRow + me.interval];
      } else {
        me.optRowIndex = me.optRow;
        me.fireEvent('actualGridInterval',rows);
        if (needClone){
          me.view.store.loadData(me.cloneRows(rows));
        } else {
          me.repaintGrid(me.cloneRows(rows));
        }
        me.gridInterval = null;
      }
      //console.log('actualize--> %d %d %d %s', me.optRowIndex, me.optRow, me.interval, needClone);
      if (needClone) {
        me.rows = me.cloneRows(rows);
        if (me.accumulatedChanges && me.accumulatedChanges.length > 0) {
          me.applyChanges(me.accumulatedChanges);
          me.accumulatedChanges = [];
        }
      }
    } else {
      console.log('!!!!!!!!!');
    }

  },
  /*
  changes : [
  [
   {row: ind,
   strike: keyIndex,
   data: [[key, value, oldvalue],...],
   oper: oper

  ]
   */
  calcData: function(data) {
    var me = this,
        promices = [];
    Ext.each(data, function(rec, ind){
        if (ind == 0) {
        rec.theor = rec[me.baseValue];
        promices.push(rec);
      } else {
        var inputData = {};
        Ext.apply(inputData, me.inputData);
        inputData.K = rec.strike;
        //$$$$$
        var expDate = new Date(1000 * me.ds.expirationDate);
        inputData.time = me.daydiff(me.today, expDate);
        //  inputData.dividends = me.getDividendsForExpirationDate(expDate)
        //row.strikePrice = parseFloat(data.strike);
        //row.ExpirationDate = rec.ExpirationDate;
        //row.time = inputData.time;
        inputData.prices = me.priceValues;

        var defer = new Ext.Deferred();
        promices.push(me.calc(inputData, rec));
      }
    });
    return promices;
  },
  cloneRows: function(rows) {
    return rows.map(function(r){
      return Ext.apply({}, r);
    });
  },

  accumulateChanges: function (changes) {
    var me = this;
    if(!me.accumulatedChanges) {
      me.accumulatedChanges = [];
    }
    for (var i = 0; i < changes.length; i++) {
      var rowChanges = changes[i],
          row = rowChanges.row,
          achanges =  me.accumulatedChanges.find(function(c) {
            return c.row == row;
          });
      if (!achanges) {
        me.accumulatedChanges.push(rowChanges);
        console.log('add accumulatedChanges row'+row);
      } else {
        achanges.data = achanges.data.concat(rowChanges.data);
        console.log('concat accumulatedChanges row'+row+' '+achanges.data.length);
      }
    }
    return me.accumulatedChanges;
  },

  applyChanges: function(changes) {
    var me = this,
        isAll = false;
    function getRowChanges(rowChanges) {
      var chs = {};
      rowChanges.forEach(function(c){
        chs[c[0]] = c[1];
      })
      return chs;
    }
    function getIntervalIndex(ind) {
       if (me.gridInterval) {
         if (ind == 0)
            return 0;
         else {
           var d = ind - me.gridInterval[0];
           return d >= 0 ? d + 1 : -1
         }
       } else {
         return ind;
       }
    }
    if (changes) {
      for (var i = 0; i < changes.length; i++) {
        var rowChanges = changes[i],
            row = rowChanges.row;
        Ext.apply(me.rows[row], getRowChanges(rowChanges.data));
        if (!rowChanges.strike) {
          isAll = true;
          me.setPriceValues(me.rows[0]);
        }
      }
    } else {
      isAll = true;
    }

      var volatiliesPromices = [];
     // console.log('-----applyChanges-------------');
      if (isAll) {
        Ext.Deferred.all(me.calcData(me.rows)).then (
            function(rows) {
              var optRow = -1;
              var delOptRow = 100000;
              Ext.each(rows, function (row, index) {
                var gridIndex = getIntervalIndex(index);
                if (gridIndex>=0 && gridIndex < me.view.store.getCount()) {
                  var gridData = me.view.store.getAt(gridIndex);
                  var deltas = {};
                  var changes = {};
                  Ext.iterate(row, function (fld, val) {
                    if (fld.indexOf('put') == 0 || fld.indexOf('call') == 0 ){
                      if (val != gridData.data[fld]) {
                        var del = parseFloat(val)  - parseFloat(gridData.data[fld]);
                        // console.log(fld + ':' + val + ' ' + del);
                        deltas['delta_' + fld] = del;
                        deltas['new_' + fld] = true;
                        deltas[fld] = val;
                        if (index > 0 && ['call_bid', 'call_ask', 'put_bid', 'put_ask','call_lastPrice', 'put_lastPrice'].indexOf(fld) >=0 ) {
                          changes[fld] =  val;
                        }
                        //$$$
                      }
                    }
                  });
                  Ext.apply(row, deltas);
                  if (row.strike && ((changes && Object.keys(changes).length > 0) || isAll)) {
                    //  console.log('    applyChanges -> ' + index + ' strike:' + gridData.data.strike +' len=' + Object.keys(deltas).length);
                    volatiliesPromices.push(me.calcVolatilityRow(row, changes, isAll, index));
                  }
                }
                if (row.strike) {
                  var d = Math.abs(parseFloat(row.strike) - me.priceValues[0].price);
                  if (delOptRow > d) {
                    delOptRow = d;
                    optRow = index;
                  }
                }

              });
              if (volatiliesPromices.length > 0) {
                Ext.Deferred.all(volatiliesPromices).then (
                    function(rws) {
                      // console.log('   loadData');
                      me.actualizeGridInterval(rows, false, optRow);
                    }, me.onReject);
              } else {
                //console.log('   loadData');
                me.actualizeGridInterval(rows, false, optRow);
              }
            },
            me.onReject
        )
      } else {
        for (var i = 0; i < changes.length; i++) {
          var rowChanges = changes[i],
              row = rowChanges.row,
             vchanges = {}, deltas={};
          Ext.iterate(rowChanges.data, function (ar) {
            var del = parseFloat(ar[1]) - parseFloat(ar[2] || 0),
              fld = ar[0];
            deltas['delta_' + fld] = del;
            deltas['new_' + fld] = true;
            if (['call_bid', 'call_ask', 'put_bid', 'put_ask', 'call_lastPrice', 'put_lastPrice'].indexOf(fld) >= 0) {
              vchanges[fld] = ar[1];
            }
          });
          if(!me.rows){
            console.log('!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!me.rows');
          }
          Ext.apply(me.rows[row], deltas);
          volatiliesPromices.push(me.calcVolatilityRow(me.rows[row], vchanges, isAll, row));
        }
        if (volatiliesPromices.length > 0) {
          Ext.Deferred.all(volatiliesPromices).then(
              function (rws) {
                me.actualizeGridInterval(me.rows, false, me.optRow);
              }, me.onReject);
        } else {
          //console.log('   loadData');
          me.actualizeGridInterval(me.rows, false, me.optRow);
        }
      }

  },

  onReject:function(err) {
    console.log(err);
  },

  fillGrid: function(data, isNewSymbol) {
    if (isNewSymbol) {
      this.view.store.loadData([]);
    }
    if(this.closed){
      return;
    }
    var me = this, row,
        rows = [],
        volatility = me.lookupReference('volatility').getValue()/100,
        yield = me.lookupReference('yield').getValue()/100;
    me.inputData = {sigma:volatility, r:yield };
    if (!data){
      return;
    }
    me.filling = true;
    me.setPriceValues.call(me, data[0]);
   // me.checkShowChart();
    Ext.Deferred.all(me.calcData(data)).then (
        function(rows){
          var promices = [], delOptRow = 100000, optRow;
          rows.forEach(function(row, ind){
            if(ind > 0 ) {
              //console.log('promice ind=%d', ind)
              promices.push(me.calcVolatilityRow(row, row, false, ind));
                var d = Math.abs(parseFloat(row.strike) - me.priceValues[0].price);
                if (delOptRow > d) {
                  delOptRow = d;
                  optRow = ind;
                }
              //console.log('d=%f optRow=%d delOptRow=%f', d, optRow, delOptRow);
            }
          })
          me.mami = 35;
          if(rows.length > 1) {
            var minStrikePrice = parseFloat(rows[1].strike), maxStrikePrice = parseFloat(rows[rows.length - 1].strike);
            var dd = Math.abs(maxStrikePrice - minStrikePrice);
            if (maxStrikePrice > 0 && dd>0) {
              me.mami = 7 * (minStrikePrice + maxStrikePrice) / dd;
            }
          } else {
            me.view.store.loadData(me.cloneRows(rows));
            me.filling = false;
            me.checkShowChart();
            if(isNewSymbol){
              me.fireEvent('volatilityChartInit', me, rows);
            }
          }
          Ext.Deferred.all(promices).then (
              function(v) {
                if(!optRow){
                  console.log('empty optRow');
                }
                me.actualizeGridInterval(rows, isNewSymbol/*true*/, optRow);
                me.filling = false;
                me.checkShowChart();
                if(isNewSymbol){
                  me.fireEvent('volatilityChartInit', me, rows);
                }
              }, me.onReject);
        }
    )
  },

  getInfoBkgColor: function (strikePrice) {
    var me = this, clr =  me.baseColor;
    if (me.colorScale && me.priceValues  && me.priceValues[0]) {
      var ind = 20 + Math.round(me.mami*(parseFloat(strikePrice) - me.priceValues[0].price)/ me.priceValues[0].price);
      if (ind >= me.colorScale.length) ind = 0;
      if (ind >=0) {
        clr = me.colorScale[ind];
      }
    }
    return clr;
  },
  prepareCSS:function () {
    for (var item in this.viewparams.display) {
      var p = this.viewparams.display[item];
      var bold = p.bold ? 'bold' : 'normal';
      var s = '.opt_' + item + ' .x-grid-cell {background-color:' + p.bkg + '; color:' + p.color + ';font-weight:' + bold + ';}';
      Ext.util.CSS.createStyleSheet(s);
      var s = '.opt_' + item + ' {background-color:' + p.bkg + '; color:' + p.color + ';font-weight:' + bold + ';}';
      Ext.util.CSS.createStyleSheet(s);
    }
  },

  repaintGrid: function(ar){
    var me = this;
    me.view.store.each(function(r, ind) {
      if (ind >= 0) {
        Ext.apply(r.data, ar[ind]);// || me.rows[ind]);
        me.view.getView().refreshNode(r);
      }
    })
  },
  /*
      recalc all grid according changes in the changeInRow0={key:value}
   */
  recalc: function(changeInRow0, needReload) {
    if(changeInRow0 && changeInRow0.data){
      this.rows[0][changeInRow0.data[0][0]] = changeInRow0.data[0][1];
    }
    this.fillGrid(this.rows, needReload);
   // this.applyChanges(changeInRow0);
        /*
         var me = this,
         isAll = false;
         if (changeInRow0) {
         Ext.each(me.priceNames, function(p, ind) {
         if (changeInRow0[p]) {
         me.priceValues[ind].price = changeInRow0[p];
         if ( p =='call_bid' || p =='call_ask' ) {
         isAll = true;
         }
         }
         });
         Object.assign(me.rows[0], changeInRow0);
         } else {
         isAll = true;
         }
         Ext.Deferred.all(me.calcData(me.rows)).then (
         function(rows) {
         var optRow = -1;
         var delOptRow = 100000;
         var volatiliesPromices = [];
         Ext.each(rows, function (row, index) {
         var gridData = me.view.store.getAt(index);
         var deltas = {};
         var changes = {};
         Ext.iterate(row, function (fld, val) {
         if (fld.indexOf('put') == 0 || fld.indexOf('call') == 0 ){
         if (val != gridData.data[fld]) {
         var del = parseFloat(val)  - parseFloat(gridData.data[fld]);
         // console.log(fld + ':' + val + ' ' + del);
         deltas['delta_' + fld] = del;
         deltas['new_' + fld] = true;

         }
         }
         });
         if (gridData.data.strike) {
         var d = Math.abs(parseFloat(gridData.data.strike) - me.priceValues[0].price);
         if (delOptRow > d) {
         delOptRow = d;
         optRow = index;
         }
         }
         Ext.apply(row, deltas);
         if ( isAll) {
         // console.log('    recalc -> ' + index + ' strike:' + gridData.data.strike +' len=' + Object.keys(deltas).length);
         volatiliesPromices.push(me.calcVolatilityRow(row, {}, isAll, index));
         }

         });
         me.optRow =  optRow;
         if (volatiliesPromices.length > 0) {
         Ext.Deferred.all(volatiliesPromices).then (
         function(rws) {
         me.repaintGrid();
         }, me.onReject);
         } else {
         me.repaintGrid();
         }
         }
         )
      }*/
    },

  format: function(v) {
      return Ext.util.Format.number(v, this.priceFormat);
  },

  calcVolatilityRow: function (row, changes, isAll, rowIndex) {
    var me= this,
        r = row,
        indB = me.priceNames.indexOf("call_bid"),
        indA = me.priceNames.indexOf("call_ask"),
        indL = me.priceNames.indexOf("call_lastPrice");
    if (indA<0) indA=0;//Offer - BaseValue, in first position baseValue(it ca be Offer, Bid too
    if (indB<0) indB=0;//Bid - BaseValue,
    if (indL<0) indL=0;//Bid - BaseValue,

    var optPrices = [], recalcFields = [];

    if (isAll) {
      ['call_bid', 'call_ask', 'put_bid', 'put_ask', 'call_lastPrice', 'put_lastPrice'].forEach(function(f){
        if (!changes[f]){
          changes[f] = row[ f];
        }
      });
    }

    if (changes.call_bid || isAll) {
      optPrices.push({option_price: changes.call_bid, price:me.priceValues[indB].price , field:'call_theorvb', volatility:true, isCall:true})
      recalcFields.push('call_theorvb');
    }
    if (changes.call_ask || isAll) {
      optPrices.push({option_price: changes.call_ask, price:me.priceValues[indA].price,  field:'call_theorva', volatility:true, isCall:true})
      recalcFields.push('call_theorva');
    }
    if (changes.put_bid || isAll) {
      optPrices.push({option_price: changes.put_bid, price:me.priceValues[indB].price, field:'put_theorvb', volatility:true})
      recalcFields.push('put_theorvb');
    }
    if (changes.put_ask || isAll) {
      optPrices.push({option_price: changes.put_ask, price:me.priceValues[indA].price, field:'put_theorva', volatility:true})
      recalcFields.push('put_theorva');
    }
    if (changes.call_lastPrice || isAll) {
      optPrices.push({option_price: changes.call_lastPrice, price:me.priceValues[indL].price, field:'call_theorvl', volatility:true})
      recalcFields.push('call_theorvl');
    }
    if (changes.put_lastPrice || isAll) {
      optPrices.push({option_price: changes.put_lastPrice, price:me.priceValues[indL].price, field:'put_theorvl', volatility:true})
      recalcFields.push('put_theorvl');
    }
    var defer = new Ext.Deferred();
    if (optPrices.length) {
      var inputData = {};
      Ext.apply(inputData, me.inputData);
      var expDate = new Date(1000 * me.ds.expirationDate);
      inputData.K = r.strike;
      inputData.time = me.daydiff(me.today, expDate);
    //  inputData.dividends = me.getDividendsForExpirationDate(expDate)
      inputData.prices = optPrices;
      inputData.usedDividend = false;//me.usedDividend;
     //console.log('    calcVolatilityRow recalcFields='+recalcFields.join(','));
      me.pool2.run(me.BS, inputData)
          .done(function(result) {
            var changes = {};
            for (var j=0; j < inputData.prices.length; j++ ) {
              var fld = inputData.prices[j].field;  //input price name
              var val = me.format(result[j]);
              if (r[fld] != val) {
                  r['delta_' + fld] =  parseFloat(val) - parseFloat(r[fld]);
                  r['new_' + fld] = true;
                  r[fld] = val;
                  changes[fld] = val;
              }
            }
     //       me.updateGridRow(row, changes);
            if (_.has(changes, 'call_theorva') || _.has(changes, 'put_theorva') || _.has(changes, 'call_theorvb') || _.has(changes, 'put_theorvb')
                || _.has(changes, 'put_theorvl') || _.has(changes, 'call_theorvl')){
              me.fireEvent('volatilityChanged', rowIndex, changes);
            }
            console.log('defer.resolve1');
            defer.resolve(r);
          });

    } else {
      console.log('defer.resolve2');
      defer.resolve(r);
    }
    return defer;
  },

  //Underlying Price was changed {fld:val}
  /*updateVolatilites: function(changes) {
    var	me = this,
        rec = me.view.store.getAt(0),//first ro = base price
        fld, optRow;
    Ext.each(me.priceNames, function(p, ind) {
      if (changes[p]) {
        me.priceValues[ind].price = changes[p];
        if ( p =='call_bid' || p =='call_ask' ) {
          fld = p;
        }
      }
    });
    if (!!fld) {
      var promices = [], delOptRow = 10000, optRow;
      me.rows.forEach(function(row, ind){
        if (ind > 0) {
          promices.push(me.calcVolatilityRow(row, {}, true, ind));
          var d = Math.abs(parseFloat(row.strike) - me.priceValues[0].price);
          if (delOptRow > d) {
            delOptRow = d;
            optRow = ind;
          }
        } else {
          if (changes[fld] != row[fld]) {
            var del = parseFloat(changes[fld])  - parseFloat(row[fld]);
            console.log(fld + ':' + changes[fld] + ' ' + del);
            row['delta_' + fld] = del;
            row['new_' + fld] = true;
            row[fld] = changes[fld];
            me.view.getView().refreshNode(me.view.store.getAt(0));
          }
        }
      });
      me.optRow = optRow;
      Ext.Deferred.all(promices).then (
          function(v) {
            me.view.store.each(function(r, ind){
             if (ind > 0) {
               Ext.apply(r.data, me.rows[ind]);
               me.view.getView().refreshNode(r);

               //  me.view.store.loadData(me.rows);
               //  var baseChanged = !!changes[me.baseValue];
               //  if (baseChanged) {
               //    changes.theor = changes[me.baseValue];
               //    me.repaintInfoCell();
             }
           })
          }, me.onReject);
    }
  },*/

  setPriceValues : function(record) {
    var me = this;
    me.priceValues = [];
    me.priceNames = [me.baseValue];
    if (me.baseValue!= "call_bid")me.priceNames.push('call_bid');
    if (me.baseValue!= "call_ask")me.priceNames.push('call_ask');
    if (me.baseValue!= "call_lastPrice")me.priceNames.push('call_lastPrice');
    if (me.baseValue!= "call_own")me.priceNames.push('call_own');
    Ext.each(me.priceNames, function(p, ind){
      me.priceValues.push({price:record[p], greeks: ind==0, field:p});
    });
  },

  /*updateGridRow: function (rec,datar) {
    //console.log(":updateGridRow "+rec.data.PKId);
    var me = this,
        view = me.getView();
    if(!view) {
      return;
    }
    var node = view.view.getNode(rec), isFirst = false;

    for (var f in datar) {
      if (f != "PKId") {
        var oldDelta = rec.data['delta_' + f];
        if (!oldDelta) {
          isFirst = true;
          oldDelta = 0;
        }
        var delta = (datar[f] - rec.data[f]).toFixed(me.PricePrecision);
        if (isNaN(delta)){
          isFirst = true;
          delta = 0;
        }
        rec.data[f] = datar[f];
        rec.data['delta_' + f] = delta;

        var ind = me.getColumnIndex(f);
        //  console.log("name="+datar.name+" "+f +" ("+index+" "+ind+") = "+datar[f]+" "+columns.length);
        if (node && ind >= 0) {
          var td = node.childNodes[0].childNodes[0].childNodes[ind];
          if (td && (delta != 0 || isFirst)) {
            var imgd = "";
            var cellInner = td.childNodes[0];
            if (f!="Info" && !isFirst){
              Ext.fly(cellInner).removeCls(me.getArrowCss(oldDelta));
              Ext.fly(cellInner).addCls(me.getArrowCss(delta));
            }
            var p =  me.precisions[f] || me.PricePrecision;
            Ext.fly(cellInner).dom.innerHTML =  parseFloat(datar[f]).toFixed(p);
            Ext.fly(td).highlight(delta > 0 ? "00aa00" : "aa0000", { stopAnimation:true, duration:300});
          }
        }


      }
    }
  },*/

  calc: function (inputData, row, callback) {
    var me= this,
        r = row;

    function getFieldName(field, suffix){
      var t =  "theor";
      switch (field) {
        case "call_bid":
          t += "b";
          break;
        case "call_ask":
          t += "a";
          break;
        case "call_lastPrice":
          t += "l";
          break;
        case "call_own":
          t += "o";
          break;


      }
      return t;
    }
    /*  var inputData= {
        K: 100,
        prices: [{field: "Last",  greeks: true,  price: 100}],
        r: 0.1,
        sigma: 0.25,
        time: 1,
      }
*/
      inputData.usedDividend = false;//me.usedDividend;
      var defer = new Ext.Deferred();
      me.pool.run(me.BS, inputData)
        .done(function(result) {
           // console.log('=> %j', result)
      for (var j=0; j< inputData.prices.length; j++ ) {
        var rj = result[j],
            fld = inputData.prices[j].field;  //input price name
        fldCall =	getFieldName(fld)
        if (inputData.prices[j].greeks){
          r.call_theor =   me.format(rj.call.price);
          r.call_delta =   me.format(rj.call.delta);
          r.call_gamma =   me.format(rj.call.gamma);
          r.call_theta =   me.format(rj.call.theta);
          r.call_vega =    me.format(rj.call.vega);
          r.call_rho = 	me.format(rj.call.rho);
          r['call_'+fldCall] = r.call_theor;
          r.put_theor =  me.format(rj.put.price);
          r.put_delta =  me.format(rj.put.delta);
          r.put_gamma =  me.format(rj.put.gamma);
          r.put_theta =  me.format(rj.put.theta);
          r.put_vega =   me.format(rj.put.vega);
          r.put_rho = 	me.format(rj.put.rho);
          r['put_'+fldCall] = r.put_theor;
        } else {
          r['call_' + fldCall] = me.format(rj.call);
          r['put_' + fldCall]  = me.format(rj.put);
        }
      }
      defer.resolve(r);
    });
    return defer;
},

  /*
   changes : [
   [
   {row: ind,
   strike: keyIndex,
   data: [[key, value, oldvalue],...],
   oper: oper

   ]
   */
  addChange: function(){
    var changes = [
      {
        row: 0,
        data: [['call_bid', parseFloat(this.rows[0].call_bid) + 1, undefined]]
      }

    ]
    this.applyChanges(changes);
  },


  showChart: function(){
    if (!this.smileChart) {
      var pars= {option:this};
      if (this.view.smileChart){
        pars.config = this.view.smileChart;
      }
      this.smileChart = WINDOWSMNG.createWindow('top.view.option.OptionSmileChart',pars);
    };
  },
  closeSmileChart: function(e){
    this.lookupReference('btnShowChart').setPressed(false);
    this.smileChart = null;
  },

  BS: function(data, done) {
    /*]
     data = {
     .K strike (exercise) price,
     .r interest rate
     .sigma volatility
     .time  time to maturity
     .prices: [{field: "Last",  greeks: true,  price: 100}],

     .dividends:[ {time:0.25, value:2.5}, {time:0.75, value:2.5}],
     .usedDividend: true
     */


      function CND(x) {
        var a1, a2, a3, a4, a5, k;
        a1 = 0.31938153, a2 = -0.356563782, a3 = 1.781477937, a4 = -1.821255978 , a5 = 1.330274429;
        if (x < 0.0)
          return 1 - CND(-x);
        else
          k = 1.0 / (1.0 + 0.2316419 * x);
        return 1.0 - Math.exp(-x * x / 2.0) / Math.sqrt(2 * Math.PI) * k
            * (a1 + k * (-0.356563782 + k * (1.781477937 + k * (-1.821255978 + k * 1.330274429))));

      }

      function cnd(x) {
        return Math.exp(-x * x / 2.0) / Math.sqrt(2 * Math.PI);
      }

      function test_option_price_black_scholes() {
        var S = 50, K = 50, r = 0.10,
            sigma = 0.30, time = 0.50;
        console.log(" Black Scholes  price = %j", option_price_black_scholes(S, K, r, sigma, time));
      };

      function option_price_black_scholes(S,       // spot (underlying) price
                                          K,       // strike (exercise) price,
                                          r,       // interest rate
                                          sigma,   // volatility
                                          time) {  // time to maturity
        //	S = 50, K = 50, r = 0.10,
        //		sigma = 0.30, time=0.50;
        var time_sqrt = Math.sqrt(time),
            d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
            d2 = d1 - (sigma * time_sqrt),
            CNDd1 = CND(d1),
            CNDd2 = CND(d2),
            cndd1 = cnd(d1),
            CNDd_2 = CND(-d2),
            CNDd_1 = CND(-d1),
            exprtime = Math.exp(-r * time),
            kte = K * time * exprtime;
        return {
          call: {
            price: S * CNDd1 - K * exprtime * CNDd2,
            delta: CNDd1,
            gamma: cndd1 / (S * sigma * time_sqrt),
            theta: -(S * sigma * cndd1) / (2 * time_sqrt) - r * K * exprtime * CNDd2,
            vega: S * time_sqrt * cndd1,
            rho: kte * CNDd2
          },
          put: {
            price: K * exprtime * CND(-d2) - S * CNDd_1,
            delta: -CNDd_1,
            gamma: cnd(d1) / (S * sigma * time_sqrt),
            theta: -(S * sigma * cndd1) / (2 * time_sqrt) + r * K * exprtime * CNDd_2,
            vega: S * time_sqrt * cndd1,
            rho: -kte * CNDd_2
          }
        }
      };

      function option_price_black_scholes_only_price(S,       // spot (underlying) price
                                                     K,       // strike (exercise) price,
                                                     r,       // interest rate
                                                     sigma,   // volatility
                                                     time, isCall) {  // time to maturity
        //	S = 50, K = 50, r = 0.10,
        //		sigma = 0.30, time=0.50;
        var time_sqrt = Math.sqrt(time), c, p
        exprtime = Math.exp(-r * time),
            d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
            d2 = d1 - (sigma * time_sqrt);
        c = S * CND(d1) - K * exprtime * CND(d2);
        p = K * exprtime * CND(-d2) - S * CND(-d1);
        //	console.log("$$$"+S+","+K+","+r+","+sigma+","+time+"=> "+c+" "+p);
        return {call: c, put: p};
      };

      /*		The algorithm used is Brent's algorithm as described in
       Numerical Recipes in C, pp. 359-362.*/

      var ITMAX = 100;
      var EPS = 3.0e-8; //Machine floating-point precision.
      var sigma_low = 0.00001;
      var sigma_high = 5;

      function zbrent(func, x1, x2, tol) {
        //Using Brent�s method, find the root of a function func known to lie between x1 and x2. The
        //root, returned as zbrent, will be refined until its accuracy is tol.
        function sign2(a, b) {
          return b >= 0 ? Math.abs(b) : -Math.abs(a);

        }

        var iter,
            a = x1, b = x2, c = x2, d, e, min1, min2,
            fa = func(a), fb = func(b), fc, p, q, r, s, tol1, xm;
        //if ((fa > 0.0 && fb > 0.0) || (fa < 0.0 && fb < 0.0))
        //console.log("Root must be bracketed in zbrent");
        fc = fb;
        for (iter = 1; iter <= ITMAX; iter++) {
          if ((fb > 0.0 && fc > 0.0) || (fb < 0.0 && fc < 0.0)) {
            c = a;// Rename a, b, c and adjust bounding interval
            fc = fa; //d.
            e = d = b - a;
          }
          if (Math.abs(fc) < Math.abs(fb)) {
            a = b;
            b = c;
            c = a;
            fa = fb;
            fb = fc;
            fc = fa;
          }
          tol1 = 2.0 * EPS * Math.abs(b) + 0.5 * tol; //Convergence check.
          xm = 0.5 * (c - b);
          if (Math.abs(xm) <= tol1 || fb == 0.0) return b;
          if (Math.abs(e) >= tol1 && Math.abs(fa) > Math.abs(fb)) {
            s = fb / fa;// Attempt inverse quadratic interpolation.
            if (a == c) {
              p = 2.0 * xm * s;
              q = 1.0 - s;
            } else {
              q = fa / fc;
              r = fb / fc;
              p = s * (2.0 * xm * q * (q - r) - (b - a) * (r - 1.0));
              q = (q - 1.0) * (r - 1.0) * (s - 1.0);
            }
            if (p > 0.0) q = -q; //Check whether in bounds.
            p = Math.abs(p);
            min1 = 3.0 * xm * q - Math.abs(tol1 * q);
            min2 = Math.abs(e * q);
            if (2.0 * p < (min1 < min2 ? min1 : min2)) {
              e = d; //Accept interpolation.
              d = p / q;
            } else {
              d = xm; //Interpolation failed, use bisection.
              e = d;
            }
          } else { //Bounds decreasing too slowly, use bisection.
            d = xm;
            e = d;
          }
          a = b; //Move last best guess to a.
          fa = fb;
          if (Math.abs(d) > tol1) //Evaluate new trial root.
            b += d;
          else
            b += sign2(tol1, xm);
          fb = func(b);
        }
        console.log("Maximum number of iterations exceeded in zbrent");
        return 0.0; // Never get here.

      }

      function option_price_implied_volatility_black_scholes(S, // spot (underlying) price
                                                             K,       // strike (exercise) price,
                                                             r,       // interest rate
                                                             option_price,   // option price(Bid, Ask)
                                                             time, isCall) {
        var time_sqrt = Math.sqrt(time),
            exprtime = Math.exp(-r * time);
        if (option_price < 0.99 * (S - K * exprtime)) { // check for arbitrage violations.
          return 0.0; // Option price is too low if this happens
        };

        function option_price_black_scholes_call_price(S,       // spot (underlying) price
                                                       K,       // strike (exercise) price,
                                                       r,       // interest rate
                                                       sigma,   // volatility
                                                       time) {  // time to maturity
          //	console.log("S="+S+" K="+K+" r="+r+" time="+time+" isCall="+isCall);
          var d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
              d2 = d1 - (sigma * time_sqrt);
          return S * CND(d1) - K * exprtime * CND(d2);
        }

        function option_price_black_scholes_put_price(S,       // spot (underlying) price
                                                      K,       // strike (exercise) price,
                                                      r,       // interest rate
                                                      sigma,   // volatility
                                                      time) {  // time to maturity
          var d1 = (Math.log(S / K) + r * time) / (sigma * time_sqrt) + 0.5 * sigma * time_sqrt,
              d2 = d1 - (sigma * time_sqrt);
          return K * exprtime * CND(-d2) - S * CND(-d1);
        };
        var fn = isCall ? option_price_black_scholes_call_price : option_price_black_scholes_put_price;
        return 100 * zbrent(function (sigma) {
              var o = fn(S,       // spot (underlying) price
                  K,       // strike (exercise) price,
                  r,       // interest rate
                  sigma,   // volatility
                  time);
              return o - option_price;
            }, sigma_low, sigma_high, 0.00001)
      }


      var rez = [];
      for (var j = 0; j < data.prices.length; j++) {
        var price = data.prices[j],
            ajusted_price = price.price;
        if (data.usedDividend) {
          for (var i = 0; i < data.dividends.length; i++) {
            ajusted_price -= data.dividends[i].value * Math.exp(-data.r * data.dividends[i].time);
          }
        }
        if (price.greeks)
          rez[j] = option_price_black_scholes(ajusted_price, data.K, data.r, data.sigma, data.time);
        else if (price.volatility) {
          rez[j] = option_price_implied_volatility_black_scholes(ajusted_price, data.K, data.r, price.option_price, data.time, price.isCall)
         // console.log("thread volatility", ajusted_price, data.K, data.r, price.option_price, data.time, price.isCall);
         // console.log("thread volatility %s %s %s %s %s %s" ,ajusted_price, data.K, data.r, price.option_price, data.time, price.isCall);
         // console.log("thread volatility %j" , rez[j]);
        } else
          rez[j] = option_price_black_scholes_only_price(ajusted_price, data.K, data.r, data.sigma, data.time);
      }
    //  console.log("thread done rez=%j",rez);
      done(rez);


}

});
