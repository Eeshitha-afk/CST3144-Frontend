let webstore = new Vue({ // The Vue instance
    el: '#app',
    data: {
        showLessons: true,
        lessons: lessons,
        searchText: '',
        sortBy: 'price', // defaults to price
        sortOrder: 'ascending', // defaults to acending
        cart: [], // Store one lesson ID for each space added to the cart
        order: {
            firstName: '',
            lastName: '',
            phone: '',
            address: '',
            city: '',
            zip: '',
            state: '',
            method: 'Home',
            gift: 'Do not send as a gift',
            sendGift: 'Send as a gift',
            dontSendGift: 'Do not send as a gift'
        },
        states: {
            AL: 'Alabama',
            AZ: 'Arizona',
            CA: 'California',
            NV: 'Nevada'
        }
    },
    methods: {
        addToCart: function(lesson) {
            if (this.canAddToCart(lesson)) {
                this.cart.push(lesson.id);
            }
        },
        canAddToCart: function(lesson) {
            return lesson.spaces > this.cartCount(lesson.id);
        },
        cartCount: function(id) {
            let count = 0;
            for (let i = 0; i < this.cart.length; i++) {
                if (this.cart[i] === id) {
                    count++;
                }
            }
            return count;
        },
        getSortValue: function(lesson) {
            // Use the spaces left after accounting for bookings in the cart
            if (this.sortBy === 'spaces') {
                return lesson.spaces - this.cartCount(lesson.id);
            }
            // Read the selected field, for example lesson['price']
            return lesson[this.sortBy];
        },
        compareLessons: function(firstLesson, secondLesson) {
            let firstValue = this.getSortValue(firstLesson);
            let secondValue = this.getSortValue(secondLesson);
            let comparison;

            // Compare words alphabetically and numbers by their difference
            if (this.sortBy === 'subject' || this.sortBy === 'location') {
                comparison = firstValue.localeCompare(secondValue);
            } else {
                comparison = firstValue - secondValue;
            }

            // Changing the sign puts the lessons in the opposite order
            if (this.sortOrder === 'descending') {
                comparison = -comparison;
            }
            // Negative means the first lesson goes before the second, positive means after
            // Zero means the two lessons have the same sort value
            return comparison;
        },
        toggleCart: function() {
            this.showLessons = !this.showLessons;
        },
        removeFromCart: function(index) {
            this.cart.splice(index, 1);
        },
        submitForm: function() {
            if (this.canCheckout) {
                // Temporary confirmation until the backend is connected
                alert('Order submitted!');
            }
        }
    },
    computed: {
        cartItemCount: function() {
            return this.cart.length;
        },
        cartLessons: function() {
            return this.cart.map(id => this.lessons.find(lesson => lesson.id === id));
        },
        sortedLessons: function() {
            // Sort a copy so the original lesson list keeps its order
            let lessonList = this.lessons.slice();
            // Use compareLessons each time sort needs to compare two lessons
            return lessonList.sort(this.compareLessons);
        },
        filteredLessons: function() {
            let search = this.searchText.trim().toLowerCase();
            return this.sortedLessons.filter(lesson => {
                let subject = lesson.subject.trim().toLowerCase();
                let location = lesson.location.trim().toLowerCase();

                // Turn numbers into text so partial matches work for them too
                let price = String(lesson.price);
                let spaces = String(lesson.spaces - this.cartCount(lesson.id));

                return subject.includes(search) || location.includes(search) || price.includes(search) || spaces.includes(search);
            });
        },
        canCheckout: function() {
            return this.cartItemCount > 0 &&
                /^[A-Za-z]+$/.test(this.order.firstName) &&
                /^[A-Za-z]+$/.test(this.order.lastName) &&
                /^[0-9]+$/.test(this.order.phone);
        }
    }
});
