Ext.define('top.view.tools.FixLog', {
  extend: 'Ext.panel.Panel',
  mixins: {
    basewindow : 'top.mixins.BaseWindow'
  },
  requires: ['top.view.tools.FixLogController', 'top.model.FixLogMsgModel'],
  controller: 'fixlogcontr',
  layout:{
    type: 'border'
  },
  listeners: {
    render: 'renderHandler'
  },
  /* tbar : [
   {

   xtype: 'segmentedbutton',
   reference: 'depthtabs',
   items: me.controller.prepareTabs(),
   listeners: {
   toggle: me.controller.toggleDepthTab,
   scope:me.controller
   }
   }
   ],*/
  items: [
    {
      xtype: 'grid',
      reference: 'grid',
      region: 'center',
      columns: [
        {
          text: 'Sender',
          flex: 1,
          dataIndex: 'sender',
          renderer: 'senderRenderer'
        }, {
          text: 'Target',
          flex: 1,
          dataIndex: 'target',
          renderer: 'targetRenderer'
        },
        {
          text: 'Msg',
          flex: 1,
          dataIndex: 'type',
          renderer : function(value, meta, rec) {
            if(rec.data.dir == 'in' || rec.data.dir =='out'){
              meta.style = "background-color:#808080;color:#FFFFFF;text-weight:bold;border-radius:.35em;text-align:center;margin:1px 5px;";
            } else if (rec.data.dir == 'net') {
              if (rec.data.icon) {
                meta.style = 'background:url(resources/images/'+rec.data.icon+'.png) left center no-repeat;padding-left:20px;left:5px;';
              }
              value = rec.data.msg;
            }
            return value;
          }
        }
       ],

      listeners: {
        select: 'onSelectRow'
      },
      viewConfig: {
        enableTextSelection: true
      },
      tbar: [
        {
          xtype: 'button',
          iconCls:'icon-fix',
          text: 'Connections',
          reference: 'connections',
          listeners: {
            menushow: 'onShowMenuConnections',
          },
          menu :  [{
              text: 'Show all',
              xtype: 'menucheckitem',
              checked : true,
              reference: 'selectAll',
              handler: 'selectAllServers'

            },
            '-',
          ]

        },
       /* {
          xtype: 'textfield',
          reference: 'commandText',
          width: 250,
        },
        {
          xtype: 'button',
          text: 'Send',
          tooltip: 'SendCommand',
          handler: 'sendCmd',
        },*/
        {
          xtype: 'tbfill'
        },
        {
          xtype:'button',
          text: 'Clear',
          handler: 'clearLog'
        }
       /*
         fieldLabel: 'Fix Servers',
         store: 'top.store.YahooLookupStore',// {type:'yahoolookup'},
         viewModel: 'marketgrid',
         xtype     : 'combobox',
         emptyText : 'Server',
         typeAhead : true,
         reference: 'lookupSymbol',
         minChars  : 2,
         displayField  : 'name',
         valueField  : 'name',
         width:100,
         matchFieldWidth: false,
         editable:
         listeners:{
         // select:'lookupSymbolHandler',
         }
         },*/
        /* {
         xtype:'button',
         text:'Send AF AD',
         tooltip:'SendCommand',
         handler: 'sendCmds',
         },
         {
         xtype:'button',
         text:'Find Symbol',
         handler:'findSymbol'},
         {
         xtype:'button',
         text:'orderStatus',
         handler:'orderStatus'}*/
      ]
    },
    {
      region:'east',
      reference: 'detail',
      xtype:'treepanel',
      split:true,
      width:400,
      // store : 'fixlogmsg',
      rootVisible: false,
      animate: false,

//      title: 'Message',
//      reserveScrollbar: true,
      //    useArrows: true,
      columns: [{
        xtype: 'treecolumn', //this is so we know which column will show the tree
        text: '',
        flex: 3,
        sortable: false,
        dataIndex: 'item',
        reference:'mainColumn',
        menuDisabled:true,
        style: {
          fontWeight: 'bold',
          color:'#2a6e9f'
        },
        listeners: {
          headerclick: 'mainColumnHeaserClick'
        }
      },{
        text: 'Value',
        flex: 2,
        dataIndex: 'value',
        menuDisabled:true,
        sortable: false
      },{
        text: 'Description',
        flex: 1,
        dataIndex: 'description',
        menuDisabled:true,
        sortable: false
      }]
    }
  ],


  initComponent: function() {
    var me = this;

    function addTreeNodeParamerers(obj) {
      obj.leaf = true;
      obj.hicon = null;
      obj.iconCls = 'icon-fix';
      obj.id = top.tools.Util.getId('fl');
      //obj.qtip = obj.Symbol + ' ' + obj.NewsSource;
      //obj.checked = obj.Active;
    }
    function prepareStore(){
      var store = Ext.create('Ext.data.TreeStore', {
        model: 'top.model.FixLogMsgModel',
        root: {
          expanded: true,
          children: [

          ]
        }
      });
      return store;
    }
    this.mixins.basewindow.setWinConfig({
      width:800,
      height:600,
      iconCls:'icon-fix',
      animCollapse:false,
      border:false,
      needSnapshot:false,
      showLoading: this.showLoading,
      layoutable:true,
      isWindowed:true,
      title: STRINGS.get('fixLog'),
      layout:'fit'


    });

    me.items[1].store = prepareStore();
    me.callParent(arguments);


  }
});