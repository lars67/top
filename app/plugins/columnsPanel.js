//сейчас меню это только дерево страниц с возможностью только  чтото выключить. Если следовать этой логике  то надо  добавить список якорей к своим страницам. Я так понтимаю пред То есть  варианты для якорей:- показать лист чекбоксов для якорей для данной страницы или даже мы может  сгенерировать в меню билдере  псевдостраницы то ксть тикие же визуально items. В рлюбом слкчае резкльтат это некий массив который бкдет передан на сервер
Ext.define("top.plugins.columnsPanel", {
    extend: 'Ext.AbstractPlugin',
    requires: ['top.plugins.columnsPanelWindow'],
    alias: 'plugin.gridcolumnspanel',
    init:function(grid){
        var me = this,
            menu = grid.columnManager.headerCt.getMenu();
        var menuColumnsHandler = grid.menuColumnsHandler || me.menuColumnsHandler;
        menu.on('beforeshow', function(){
            menu = this.columnManager.headerCt.getMenu();
            var columnItem = _.find(menu.items.items, function(i){
                return i.itemId == "columnItem";
            })
            if (columnItem){
                columnItem.menu = null;
                columnItem.on('click',function(itm,e){
                    if(menuColumnsHandler){
                        menuColumnsHandler();
                    } else {
                        var w = WINDOWSMNG.createOneWindow('top.plugins.columnsPanelWindow', {gridView:grid, columns:grid.columns});
                        w.setPosition(e.pageX, e.pageY);
                    }
                    menu.hide();
                });
            }
        }, grid);

    }
})