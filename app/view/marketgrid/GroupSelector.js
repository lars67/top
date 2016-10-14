Ext.define('top.view.marketgrid.GroupSelector', {
    extend: 'Ext.window.Window',
    requires:['top.model.GroupModel'],
    closeAction: 'destroy',
    width:400,
    height:500,
    layout:'border',
    initComponent:function() {
        var me =this,
            serverFiles = CONTROLLER.serverFiles,
            store;
        me.title = STRINGS.get('groups');

        function prepareGroups(){
            var groups = serverFiles.groups;
            var rezz = _.groupBy(groups, function (itm) {
                return itm.CountryName;
            });
            groups =[];
            for (var p in rezz) {
                for (var j = 0; j < rezz[p].length; j++) {
                    rezz[p][j].leaf = true;
                    rezz[p][j].hicon = null;
                    rezz[p][j].iconCls = 'icon-stock';
//                    rezz[p][j].CountryName = dataHolder.getCountryName(rezz[p][j]);
                    // r.country = serverFiles.getCountry(r.symbol, r.exchDisp).replace(" ", "-");
                    rezz[p][j].id =  top.tools.Util.getId('gs');
                    rezz[p][j].qtip = rezz[p][j].Note;
                }
                var ro = {CountryCode:p, children:rezz[p], CountryName:rezz[p][0].CountryName, id:  top.tools.Util.getId('gs')};
                groups.push(ro);
            }

            store = Ext.create('Ext.data.TreeStore', {
                model:'top.model.GroupModel',
                root : 	 {
                    children :groups
                },
               // sorters: [{
               //     property: 'CountryName',
                //    direction: 'ASC' //for descending change to 'DESC'
               // }],
                folderSort:true
            });
            //  treepanel.reconfigure(store);*/
        }

        prepareGroups();
        me.items =[
            {
               /* tbar: [
                    {
                        xtype:'checkbox',
                        boxLabel: 'Open group in the new tab',
                        id: 'openInNewTab'
                    }
                     ],*/
        xtype: 'treepanel',
                //collapsible:false,
                useArrows:true,
                rootVisible:false,
                id:'treeMarket',
                //multiSelect:true,
                hideHeaders: true,
                //store: store,
                cls:'market-page-tree-panel',
                region:'center',
                root: {
                    expanded: true

                },

                columns:[
                    {
                        xtype:'treecolumn', //this is so we know which column will show the tree
                        text:STRINGS.get('country'),
                        flex:1,
                        sortable:true,
                        dataIndex:'CountryName',
                        renderer: me.renderCountryName
                    },
                    {
                        text:STRINGS.get('provider'),
                        flex:1,
                        dataIndex:'Provider',
                        sortable:true
                    }
                ],
                listeners:{
                    scope: me,
                   // selectionchange: me.selectionChanged,
                    beforeitemclick:me.beforeItemCollapse
                },
                viewConfig:{
                 listeners:{
                 scope: me,
                 itemdblclick: me.itemDblClick
                 }
                 }



            }];


        this.callParent(arguments);
        Ext.getCmp('treeMarket').reconfigure(store);
    },

    renderCountryName: function(val, p, record) {
       // if (record.data.Feature == "link")
        //    return record.data.CountryName ? '<a href="">Trading parthners in ' + record.data.CountryName + '</a>' : '';
       // if (record.data.Feature == "new")
        //    return val;
        if (record.data.leaf)
            return " " + record.data.FullName;
        else if (record.data.CountryName == "")
            return " " + record.data.FullName;
        else
            return Ext.String.format('<img src="'+CONTROLLER.resourcePath+'/Images/Flags/16x16/{1}.png" width="16" height="16">&nbsp;{0}&nbsp;{2}', val, record.data.CountryName.replace(" ", "-"), record.data.FullName);
    },
    beforeItemCollapse: function(item, record ){
        if (record.isExpandingOrCollapsing) {
            record.isExpandingOrCollapsing = false;
        }
    },
    itemDblClick : function (view, rec, item, index, event) {
        var s = "";
        if (rec.data.leaf) {
            var r = CONTROLLER.serverFiles.getData('groupItems', 'groupId', rec.data.groupId);
            if (r && r.symbols) {
                this.marketgridController.setUrl(r.symbols, rec.data);//, Ext.getCmp('openInNewTab').getValue());
            } else if (!r || !r.symbols) {
                if (SETTINGS.marketgrid.questionOnGroupSwitch) {
                    Ext.MessageBox.alert(rec.data.Name, 'Group is empty');
                } else {
                    this.marketgridController.clear()
                }
            }
            this.close();
        }
    },
});



