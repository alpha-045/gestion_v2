## 📋 New Tasks — Stock

### 📥 Entrée Stock — Optimisation
- [ ] Barcode scanner → article يتزاد مباشرة بلا كليك
- [ ] إلا سكان نفس article مرتين → quantité += 1
- [ ] Quantité تقبل decimales (`0.5`, `0.200`)
- [ ] Fournisseur selector (optional)
- [ ] Note field
- [ ] عند confirm:
  - [ ] `stock.quantite` += quantite لكل article
  - [ ] `mouvements_stock`: type=`entree`, motif=`achat`

### 🔄 Mouvement de Stock — Optimisation
- [ ] Filter tabs: Tous / Entrée 🟢 / Sortie 🔴 / Retour 🔵 / Ajustement 🟡
- [ ] Filter période: Aujourd'hui / Hier / Semaine / Mois
- [ ] Search par nom article ou code_article
- [ ] Grouper les lignes par date (header par jour)
- [ ] Color coding par type mouvement
- [ ] Total entrées vs sorties فالأسفل
- [ ] كليك sur ligne → détail complet (qui, quand, référence)
- [ ] Export PDF / Excel ديال الحركات
- [ ] Pagination أو infinite scroll

### 🗄️ Database — زيد column
- [ ] زيد `fournisseur_id` فـ `mouvements_stock`:
  ```sql
  $table->foreignId('fournisseur_id')
        ->nullable()
        ->constrained('fournisseurs')
        ->nullOnDelete()
        ->after('article_id');
  ```
- [ ] `quantite` → بدل من `DECIMAL(10,2)` لـ `DECIMAL(10,3)` (باش يقبل 0.200)