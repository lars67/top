Ext.define('top.view.settings.SettingsHeader', {
    extend: 'Ext.Component',
    alias: 'widget.settings_header',
    cls: 'x-panel-body-default',
    tpl: [
        '<div class="settings-header-wrapper"><span  class="settings-header-title">{title}</span>',
        '<hr class="settings-header-hr"/>',
        '<div class="settings-header-text">{text}</div></div>'
    ],
    data: {
        title: 'Title',
        text:'Detail'
    },
    afterRender: function() {
        this.callParent(arguments);
    },
    initComponent: function() {
        this.update(this.data); // 3
        this.callParent(arguments);
    }
});
