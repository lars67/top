Ext.define("top.plugins.columnsPanelWindow",{
    "extend": 'Ext.grid.Panel',
    mixins: {
        basewindow : 'top.mixins.BaseWindow'
    },
    padding:5,
    viewConfig: {
        plugins: {
            ddGroup: 'ddColumn',
            ptype: 'gridviewdragdrop',
            enableDrop: false
        }
    },
    initComponent:function () {
        var me = this,
            ddGroup = me.gridView.headerCt.reorderer.dropZone.ddGroup;

        function findColumnByDataIndex(grid, dataIndex) {
            var selector = "gridcolumn[dataIndex=" + dataIndex + "]";
            return grid.down(selector);
        };



        function getColumns(columns){
            var cols =[];
            Ext.each(columns, function(c){
                cols.push({visible:!c.hidden, name:c.text, dataIndex:c.dataIndex});
            });
            return cols;
        }

        me.store = Ext.create('Ext.data.Store', {
            fields: ['visible', 'name', 'dataIndex'],
            data: getColumns(me.columns, false)
        });


        me.columns= [
            {
                header: 'Column',
                dataIndex: 'name',
               // flex:1
                width: 160,
            },
            {
                xtype: 'checkcolumn',
                header: 'Visible',
                dataIndex: 'visible',
                listeners: {
                    checkchange:function(view, rowIndex, checked, eOpts ){
                        var grid = view.up('grid').getView(),
                            row = grid.getRow(rowIndex),
                            record = grid.getRecord(row),
                            dataIndex = record.data.dataIndex;//name;
                        columnToHide = findColumnByDataIndex(me.gridView, dataIndex);
                        if (columnToHide) {
                            if (checked) {
                                columnToHide.show();
                            } else {
                                columnToHide.hide();
                            }
                        }
                    }
                }
            }
        ];
        /*me.viewConfig = {
            plugins: {
                ddGroup: ddGroup,//'ddGridColumn',
                ptype: 'gridviewdragdrop',
                enableDrop: false,
                dragZone: {
                    getDragData: function(e) {
                        var view = this.view,
                            item = e.getTarget(view.getItemSelector());
                        if (item) {
                            me.record = view.getRecord(item);
                            me.col = findColumnByDataIndex(me.gridView, me.record.data.dataIndex);
                            me.ddelColumnHeader = document.createElement('div');
                            me.ddelColumnHeader.role = 'presentation';
                            me.ddelColumnHeader.innerHTML = me.record.data.dataIndex;
                            return {
                                header: me.col,
                                copy: view.copy || (view.allowCopy && e.ctrlKey),
                                event: e,
                                view: view,
                                ddel: me.ddelColumnHeader,
                                item: item,
                                records: view.getSelectionModel().getSelection(),
                                fromPosition: Ext.fly(item).getXY()
                            };
                        }
                    },
                    afterDragDrop: function( target, e, id ) {
                        me.record.set("visible", true);
                        me.col.show();

                    },
                    onInitDrag: function(x, y) {
                        var self = this,
                            data = self.dragData,
                            view = data.view;
                        self.ddel.setHtml(me.record.data.dataIndex);
                        self.proxy.update(self.ddel.dom);
                        self.onStartDrag(x, y);
                        return true;
                    }
                }
            }
        };*/
        me.mixins.basewindow.setWinConfig({
                    width:400,
                    height:360,
                    title: STRINGS.get('Columns'),
                    animCollapse:false,
                    border:false,
                    needSnapshot:false,
                    showLoading:false,
                    resizable:true,
                    layoutable:false,
                    layout:'fit'


        });

        this.callParent(arguments);
    }
});
