Ext.define('top.view.tools.FixLogController', {
  extend: 'Ext.app.ViewController',
  alias: 'controller.fixlogcontr',
  requires: [
    'Ext.data.StoreManager',
    'Ext.Action'
  ],
  defClientColors: ['#FF1111', '#1abc9c', '#FFa000', '#FFa000'],
  defServerColors: ['#3498db', '#34aa98', '#FF0000', '00FF00'],
  clientColors: {},
  serverColors:{},
  init: function () {
    var me = this;
    me.filters = {};
    me.selectAll = me.lookupReference('selectAll').checked,
    createStore();



    function createStore(){
      var rows =[];
      top.service.FixWSClient.outinMessages.forEach(function(m){
        rows.push(m);
      });
      var store = Ext.create('Ext.data.Store', {
        fields: ['dir', 'sender', 'target', 'type',  'msg', 'server'],
        data:  rows,

      });
      me.lookupReference('grid').getView().setStore(store);
      CONTROLLER.fix.on('log', me.onLog,  me);
    }

    function getSessionColor(nm) {
      if(!me.clientColors[nm]){
        me.clientColors[nm] = me.defClientColors.shift();
      }
      return me.clientColors[nm];
    }
    function getServerSessionColor(nm) {
      if(!me.serverColors[nm]){
        me.serverColors[nm] = me.defServerColors.shift();
      }
      return me.serverColors[nm];

    }

    me.senderRenderer = function (val, meta, rec) {
      if (rec.data.dir == 'out'){
        meta.style = "background-color:"+getSessionColor(val)+";color:white;text-weight:bold;border-radius:.35em;text-align:center;margin:1px 5px;";
      } else if(rec.data.dir == 'in' || rec.data.dir == 'net') {
        meta.style = "background-color:"+getServerSessionColor(val)+";color:white;text-weight:bold;border-radius:.35em;text-align:center;margin:1px 5px;";
      }
      return val;
    }
    me.targetRenderer = function (val, meta, rec) {
      if (rec.data.dir == 'out'){
        meta.style = "background-color:"+getServerSessionColor(val)+";color:white;text-weight:bold;border-radius:.35em;text-align:center;margin:1px 5px;";
      } else if(rec.data.dir == 'in') {
        meta.style = "background-color:"+getSessionColor(val)+";color:white;text-weight:bold;border-radius:.35em;text-align:center;margin:1px 5px;";
      }
      return val;
    }
  },

  onLog:function(l){
    this.lookupReference('grid').getView().store.add(l);
  },

  renderHandler:function(){
    var me = this;
    //  me.lookupReference('logList').getStore().useGroups = true;

  },
  onSelectRow: function(sel, rec, rowId){
    this.fillDetails(rec.data);
  },
  onCloseWin: function(){
    this.stopped = true;
    CONTROLLER.fix.un('log', this.onLog, this);
  },

  fillDetails:function(msgAll){
    var SOHCHAR = String.fromCharCode(1);

    function processChilds(node, ar) {
      function process(node, obj){
        for (var m in obj) {
          var mm = CONTROLLER.serverFiles.fix.headerFieldMap[m];
          if(mm) {
            items.children[0].children.push({item: (mm ? mm._name : '')+ ' ('+ m + ')', tag:m, value: tmsg[m],  leaf:true, hicon:null, iconCls:''})
          } else {
            var mm = CONTROLLER.serverFiles.fix.fieldMap[m];
            if (Array.isArray(obj[m])) {
              var newNode = {item: (mm ? mm._name : '')+ ' ('+ m + ')', leaf: false, children: []};
              node.children.push(newNode);
              obj[m].forEach(function(subObj, ind){
                if (Object.keys(subObj).length > 0){
                  var n = {item:  '[' + ind + ']', leaf: false, children: []};
                  newNode.children.push(n);
                  processChilds(n, subObj);
                } else {
                  processChilds(newNode, subObj);
                }
              })
            } else {
              node.children.push({
                item: (mm ? mm._name : '')+ ' ('+ m + ')',
                tag: m,
                value: obj[m],
                description : CONTROLLER.fix.getFieldEnumValue(m, obj[m], true),
                leaf: true,
                hicon: null,
                iconCls: ''
              })
            }
          }
        }
      }

      if (Array.isArray(ar)){
        ar.forEach(function(obj) {
          process(node, obj)
        });
      } else {
        process(node,  ar)
      }

    }
    var me = this,
        detailTree = me.lookupReference('detail'),
        items = { expanded: true, children:[]}
    if (msgAll.dir == 'in' || msgAll.dir == 'out'){
      items = { expanded: true, children:[
        { item: 'Header', leaf:false, children:[]},
        { item: 'Body', leaf:false, children:[],expanded: true}
      ]
      };
      this.msg = msgAll.msg;
      var ar = msgAll.msg.split(SOHCHAR),
          tmsg = CONTROLLER.fix.fixParser.parse(ar);
      this.lookupReference('mainColumn').setText('<span style="color:#FF0;background-color:#2a6e9f;font-size:20px">'+tmsg[35]+'</span> '+msgAll.type);
      processChilds(items.children[1], tmsg);
    }
    detailTree.setRootNode(items);

    /*
     expanded: true,
     children: [
     { text: "child 1", leaf: true },
     { text: "child 2", expanded: true, children: [
     { text: "sub child 1", leaf: true },
     { text: "sub child 2", leaf: true}
     ] },
     { text: "child 3", leaf: true }
     ]
     */
  },
  mainColumnHeaserClick:function(){
    Ext.MessageBox.show({
      title: this.lookupReference('mainColumn').text,
      msg: '',
      width:700,
      buttons: Ext.MessageBox.OK,
      multiline: true,
      modal: false,
      value: this.msg
    });
  },
  clearLog:function() {
    CONTROLLER.fix.clearLog();
    this.lookupReference('grid').getView().store.loadData([]);
  },

  sendCmd:function() {
    var me = this,
        soc = String.fromCharCode(1),
        txt =  me.lookupReference('commandText').getValue(),
        sep = txt.indexOf(soc) > 0 ? soc : txt.indexOf('|') > 0 ? '|' : ' ',
        tags = txt.split(sep),
        msg =  {};
    Ext.each(tags, function(pair){
      var ar = pair.split('=');
      msg[ar[0]] = ar[1];
    })
    /* var c = me.fixWS.prepareMsg(msg);
     console.log(c);
     Ext.Msg.show({
     title:'Send?',
     message: 'Send: command?',
     buttons: Ext.Msg.YESNO,
     icon: Ext.Msg.QUESTION,
     fn: function(btn) {
     if (btn === 'yes') {*/
    me.fixWS.send(msg);
    /*    } else {
     console.log('Cancel pressed');
     }
     }
     });*/
  },
  sendCmds:function(){
    /*
     8=FIX.4.49=9435=AF34=249=CITY52=20160601-09:19:53.03256=Fats Fast Market100=XPRA584=~XPRA:T-15585=110=254
     8=FIX.4.49=9435=AF34=349=CITY52=20160601-09:19:53.03356=Fats Fast Market100=XVIE584=~XVIE:T-16585=110=003
     8=FIX.4.49=10035=AD34=449=CITY52=20160601-09:19:53.03756=Fats Fast Market100=XPRA263=1568=~XPRA:T-19569=110=057
     8=FIX.4.49=10035=AD34=549=CITY52=20160601-09:19:53.03856=Fats Fast Market100=XVIE263=1568=~XVIE:T-20569=110=053
     8=FIX.4.49=28335=834=249=Fats Fast Market52=20160601-
     var me = this, af1 = {'35':'AF', '100':'XPRA', '584':'~XPRA:T-115', '585':1},
     af2 = {'35':'AF', '100':'XVIE', '584':'~XVIE:T-116', '585':1},
     ad1 = {'35':'AD', '100':'XPRA', '568':'~XPRA:T-119', '569':1, 263:1},
     ad2 = {'35':'AD', '100':'XVIE', '568':'~XVIE:T-120', '569':1, 263:1};
     me.fixWS.send(af1);
     me.fixWS.send(af2);
     me.fixWS.send(ad1);
     me.fixWS.send(ad2);*/
    //8=FIX.4.49=9935=x34=249=CITY52=20160601-12:05:01.19256=Fats Fast Market100=XVIE263=0320=~XVIE:T-20559=410=232
    // var cmx = {'35':'x', '100':'XPRA', '263':0,  '559':'4' }
    //   this.fixWS.securityList(cmx);
    WINDOWSMNG.getFixWSClient().then(
        function (fixWS) {
          fixWS.securityList({'35':'x', '100':'XVIE', '263':0,  '559':'4' });
          fixWS.securityList({'35':'x', '100':'XNYS', '263':0,  '559':'4' });
        },
        function(err){
          CONTROLLER.showNotification(err, 'FIX Server', 'Error in connection establishment', 5000)
        }
    )
  },

  applyFilter: function(){
    var me = this;
    var store = me.lookupReference('grid').getView().getStore(store);
    store.clearFilter();
    store.filterBy(function (item) {
      if (me.selectAll || Object.keys(me.filters) === 0)
        return true;
      else if (me.filters[item.data.server]){
        return me.filters[item.data.server]
      } else {
        return false;
      }
    });
  },


  onShowMenuConnections: function() {
    var me = this;
    var connections = me.lookupReference('connections'),
        selectAll = me.lookupReference('selectAll').checked,
        menu = connections.getMenu();
    while (menu.items.length > 2) {
      menu.remove(menu.items.items[menu.items.length -1]);
    }
    CONTROLLER.fix.sessions.forEach(function(ses){
      var item = menu.add({
        xtype: 'menucheckitem',
        text: ses.sessionName,
        checked:   selectAll || me.filters[ses.sessionName],
        handler: function(chb){
          me.filters[chb.text] = chb.checked;
          me.lookupReference('selectAll').setChecked(false);
          me.selectAll = false;
          me.applyFilter();
        }
      });
      if (selectAll) {
        me.filters[ses.sessionName] = true;
      }

    })


  },

  selectAllServers: function(){
    var me = this;
    var connections = me.lookupReference('connections'),
        menu = connections.getMenu();
    for(var j = 2; j<menu.items.length;j++) {
      menu.items.items[j].setChecked(true);
      me.filters[menu.items.items[j].text] = true;
    }
    me.selectAll = true;;
    me.applyFilter();
  }


})