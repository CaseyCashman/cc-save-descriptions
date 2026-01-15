ig.module("save-descriptions")
    .requires(
        "impact.feature.storage.storage",
        "game.feature.menu.gui.save.save-list",
        "game.feature.menu.gui.save.save-menu"
    )
	.defines(() => {
        sc.SaveList.inject({
            init() {
                this.parent();
                // Remove old callback first to ensure that selectedSlot is set before checking it
                this.buttongroup.removeSelectionCallback();
                this.buttongroup.addSelectionCallback(function (a) {
                    // Set selectedSlot (original code)
                    this.selectedSlot = a.slot != void 0 && a.slot >= -2 ? a : null;

                    // New code to get and display description
                    if (this.selectedSlot && this.selectedSlot.slot >= 0) {
                        let i = this.selectedSlot.slot;
                        var f = ig.storage.slots;  // Get info from save file
                        let data = f[i].getData(); 
                        sc.menu.setInfoText(data["description"] || ig.lang.get("sc.gui.menu.save-menu.no-description"));
                    }
                    else if (this.selectedSlot && this.selectedSlot.slot == -1) {
                        sc.menu.setInfoText(ig.lang.get("sc.gui.menu.save-menu.new-save-description"));
                    }
                    else if (this.selectedSlot && this.selectedSlot.slot == -2) {
                        sc.menu.setInfoText(ig.lang.get("sc.gui.menu.save-menu.autosave-description"));
                    }
                }.bind(this)); 
            },

            onDescriptionEdit() {
                if (this.selectedSlot && this.selectedSlot.slot >= 0)
                    return this.selectedSlot.slot;
                else {
                    var b = ig.lang.get("sc.gui.menu.save-menu.description-info-title") + "\n\n" + ig.lang.get("sc.gui.menu.save-menu.description-info-content"), 
                    b = new sc.CenterMsgBoxGui(b, { maxWidth: 300, speed: ig.TextBlock.SPEED.IMMEDIATE }, "black", 0.9); 
                    b.hook.zIndex = 15E4;
                    b.hook.pauseGui = true; 
                    ig.gui.addGuiElement(b);
                    return null;
                }
            }
        });

        sc.SaveMenu.inject({
            // Add info for new hotkey
            init() {
                this.parent();
                this.hotkeyDescription = new sc.ButtonGui(
                    "\\i[help4]" + ig.lang.get("sc.gui.menu.hotkeys.editDescription"), 
                    void 0, 
                    true, 
                    sc.BUTTON_TYPE.SMALL
                ); 
                this.hotkeyDescription.keepMouseFocus = true; 
                this.hotkeyDescription.hook.transitions = { 
                    DEFAULT: { state: {}, time: 0.2, timeFunction: KEY_SPLINES.EASE }, 
                    HIDDEN: { state: { offsetY: -this.hotkeyDescription.hook.size.y }, time: 0.2, timeFunction: KEY_SPLINES.LINEAR } }; 
                this.hotkeyDescription.onButtonPress = this.onDescriptionButtonPressed.bind(this); 
                this.descriptionSlot = null;
            },
            onHotkeyDescriptionCheck() { return sc.control.menuHotkeyHelp4() },
            onDescriptionButtonPressed() {
                // Open description editor only if hovering over a slot
                let slot = this.list.onDescriptionEdit();
                if (slot != null) this.toggleMask(slot);
            },
                
            // Implement hotkey helper clickability
            onAddHotkeys(a) {
                sc.menu.buttonInteract.addGlobalButton(
                    this.hotkeyHelp, this.onHotkeyHelpCheck.bind(this)); 
                sc.menu.loadClearFilesOnly || sc.menu.buttonInteract.addGlobalButton(
                    this.hotkeyDelete, this.onHotkeyDeleteCheck.bind(this)); 
                sc.menu.loadMode || sc.menu.buttonInteract.addGlobalButton(
                    this.hotkeyNew, this.onHotkeyNewCheck.bind(this)); 
                sc.menu.buttonInteract.addGlobalButton(
                    this.hotkeyDescription, this.onHotkeyDescriptionCheck.bind(this));
                this.commitHotKeysToTopBar(a)
            },
            // Add hotkey helper buttons to screen (hide help key to make room for description)
            commitHotKeysToTopBar(a) { 
                sc.menu.addHotkey(function () { return this.hotkeyDescription }.bind(this)); 
                sc.menu.loadMode || sc.menu.addHotkey(function () { return this.hotkeyNew }.bind(this)); 
                sc.menu.loadClearFilesOnly || sc.menu.addHotkey(function () { return this.hotkeyDelete }.bind(this)); 
                // sc.menu.addHotkey(function () { return this.hotkeyHelp }.bind(this)); 
                sc.menu.commitHotkeys(a) }, onBackButtonPress: function () { sc.menu.popBackCallback(); sc.menu.popMenu() 
            },

            // Function for creating text input popup
            _createMask() {
                var mask_outer_div = ig.dom.create("div"); 
                mask_outer_div.addClass("langEdit");
                mask_outer_div.addClass("descriptionEdit"); 

                var mask_inner_div = ig.dom.create("div");
                mask_inner_div.addClass("container");
                mask_outer_div.append(mask_inner_div); 

                // Add aaallllll the HTML
                if (!this.panels) this.panels = {};
                this.panels.user = "";
                var form = this.form = ig.dom.create("form"), 
                screen_1_user_div = this.panels.user = ig.dom.html('<div class="user"></div>'); 
                this.panels.user.append(ig.dom.html("<h2>" + ig.lang.get("sc.gui.menu.description-menu.title") + "</h2>"));

                var descriptionInput = ig.dom.html('<input type="text" name="descriptionInput" class="description-input" maxLength="60" placeholder="' + ig.lang.get("sc.gui.menu.description-menu.input-placeholder") + '"/>'); 
                this.panels.user.append(descriptionInput);
                this.panels.user.append("</br>");

                var submit_button = ig.dom.html('<button type="button">' + ig.lang.get("sc.gui.menu.description-menu.confirm") + "</button>"); 
                screen_1_user_div.append(submit_button); 
                var cancel_button = ig.dom.html('<button type="button">' + ig.lang.get("sc.gui.menu.description-menu.cancel") + "</button>");
                screen_1_user_div.append(cancel_button); 
                form.append(screen_1_user_div); 

                // Make stuff clickable
                ig.dom.bind(submit_button, "click", this.doDescriptionSave.bind(this)); 
                ig.dom.bind(cancel_button, "click", this.closeMask.bind(this)); 
                mask_inner_div.append(form); 

                ig.dom.bind(mask_inner_div, "click", function (mask_inner_div) { 
                    mask_inner_div = mask_inner_div.target; 
                    if (mask_inner_div.className == "original") { 
                        var mask_outer_div = $(mask_inner_div.parentNode); 
                        mask_outer_div.addClass("edit"); 
                    } }); 

                // CSS fixes to make it pretty
                var outer_css = {
                    "margin-left": "5px",
                    "margin-right": "5px",
                    "font-family": "CrossCodeKR",
                    "font-size": "16pt"
                }
                mask_outer_div.css(outer_css);

                var panel_width = 550, panel_height = 150;
                var container_css = {
                    "background": "#080808",
                    "border": "3px solid #444",
                    "width": `${panel_width}px`,
                    "height": `${panel_height}px`,
                    "left": "50%",
                    "top": "50%",
                    "margin-left": `-${panel_width/2}px`,
                    "margin-top": `-${panel_height/2}px`
                }
                mask_inner_div.css(container_css);
                
                var input_css = {
                    "width": "425px",
                    "margin": "12px",
                    "padding": "5px 8px",
                    "font-size": "15px"
                }
                descriptionInput.css(input_css);

                var button_css = {
                    "font-family": "CrossCode",
                    "padding": "6px 14px 8px"
                }
                submit_button.css(button_css);
                cancel_button.css(button_css);

                // Add final product to document
                this.mask = mask_outer_div; 
                this.mask.hide(); 
                document.body.appendChild(this.mask[0]);
            },

            // Mask controls
            toggleMask(slot) { this.maskVisible ? this.closeMask() : this.showMask(slot) }, 
            showMask(slot) {
                this.maskVisible = true; 
                ig.system.setFocusLost(); 
                this.mask || this._createMask(); 
                var f = ig.storage.slots;  // Get info from save file
                let data = f[slot].getData(); 
                $(".description-input")[0].value = data["description"] || ""; // Edit existing description if it exists
                this.descriptionSlot = slot;
                this.panels.user.show(); 
                this.mask.show(); 
            }, 
            closeMask() { 
                this.maskVisible = false; 
                ig.system.focusLost = false; 
                this.mask.hide() ;
                this.descriptionSlot = null;
            }, 
            doDescriptionSave() {
                var description = $(".description-input")[0].value;
                let slotData = ig.storage.slots[this.descriptionSlot].getData();
                ig.storage.slots[this.descriptionSlot].mergeData({description: description});
                console.log(`Merged description into slot ${this.descriptionSlot}:`, slotData);

                ig.storage._saveToStorage();
                this.closeMask();
            }, 

            exitMenu: function () {
                // Remove description hotkey and editor popup on menu exit
                sc.menu.buttonInteract.removeGlobalButton(this.hotkeyDescription); 
                if (this.mask) document.body.removeChild($(".descriptionEdit")[0]);
                this.parent();
            }, 
        });
	});
