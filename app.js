const serverUrl = 'https://M01036986-after-school.onrender.com';

let webstore = new Vue({ // The Vue instance
    el: '#app',
    data: {
        showLessons: true,
        lessons: [],
        teachers: [],
        selectedTeacherId: '',
        searchText: '',
        searchResults: null,
        searchRequest: 0,
        sortBy: 'price', // defaults to price
        sortOrder: 'ascending', // defaults to acending
        cart: [], // Store one lesson ID for each space added to the cart
        submittingOrder: false,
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
    created: function() {
        fetch(serverUrl + '/teachers').then(function(response) {
            if (!response.ok) {
                throw new Error('Could not load teachers.');
            }
            return response.json();
        }).then(function(teachers) {
            if (!Array.isArray(teachers)) {
                throw new Error('Expected a list of teachers.');
            }
            webstore.teachers = teachers;
        }).catch(function(error) {
            console.error(error);
        });

        // Load the lessons when Vue starts
        return fetch(serverUrl + '/lessons').then(
            function(response) {
                if (!response.ok) {
                    throw new Error('Could not load lessons.');
                }

                return response.json().then(
                    function(json) {
                        if (!Array.isArray(json)) {
                            throw new Error('Expected a list of lessons.');
                        }
                        webstore.lessons = json;
                        webstore.searchResults = null;
                        return webstore.searchLessons();
                    }
                );
            }
        ).catch(function(error) {
            console.error(error);
        });
    },
    watch: {
        searchText: function() {
            this.searchResults = null;
            this.searchLessons();
        },
        cart: function() {
            this.searchLessons();
        }
    },
    methods: {
        searchLessons: function() {
            let search = this.searchText.trim();
            this.searchRequest++;
            let request = this.searchRequest;

            if (!this.showLessons || search === '') {
                this.searchResults = null;
                return;
            }

            // Include one lesson ID for each space in the cart
            let url = serverUrl + '/search?q=' + encodeURIComponent(search) +
                '&cart=' + encodeURIComponent(this.cart.join(','));

            return fetch(url).then(function(response) {
                if (!response.ok) {
                    throw new Error('Search request failed: HTTP ' + response.status);
                }
                return response.json();
            }).then(function(lessons) {
                // Ignore older responses if the search or the cart has changed
                if (request !== webstore.searchRequest) {
                    return;
                }
                if (!Array.isArray(lessons)) {
                    throw new Error('Expected a list of lessons.');
                }

                // Keep the full lesson list up to date for the cart
                for (let lesson of lessons) {
                    let index = webstore.lessons.findIndex(item => item.id === lesson.id);
                    if (index === -1) {
                        webstore.lessons.push(lesson);
                    } else {
                        webstore.lessons.splice(index, 1, lesson);
                    }
                }
                webstore.searchResults = lessons;
            }).catch(function(error) {
                console.error(error);
            });
        },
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
            this.searchLessons();
        },
        removeFromCart: function(lessonId) {
            let index = this.cart.lastIndexOf(lessonId);
            if (index !== -1) {
                this.cart.splice(index, 1);
            }
        },
        updateLessonSpaces: function(lesson) {
            // Work out how many spaces will be left after this order
            let spaces = lesson.spaces - this.cartCount(lesson.id);

            return fetch(serverUrl + '/lessons/' + lesson.id, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ spaces: spaces })
            }).then(function(response) {
                if (!response.ok) {
                    throw new Error('Could not update spaces for ' + lesson.subject + ': HTTP ' + response.status);
                }
                return { lesson: lesson, spaces: spaces };
            });
        },
        submitForm: function() {
            if (!this.canCheckout) {
                return;
            }

            // Send one lesson ID for each space booked, including repeated IDs
            let order = {
                firstName: this.order.firstName,
                lastName: this.order.lastName,
                phone: this.order.phone,
                lessonIDs: this.cart.slice()
            };

            this.submittingOrder = true;
            return fetch(serverUrl + '/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(order)
            }).then(
                function(response) {
                    if (!response.ok) {
                        throw new Error('Order request failed: HTTP ' + response.status);
                    }

                    // Send one update per lesson, even if several spaces were booked
                    let updates = [];
                    for (let lesson of webstore.cartLessons) {
                        updates.push(webstore.updateLessonSpaces(lesson));
                    }
                    return Promise.allSettled(updates);
                }
            ).then(function(results) {
                let updateFailed = false;
                for (let result of results) {
                    if (result.status === 'fulfilled') {
                        result.value.lesson.spaces = result.value.spaces;
                    } else {
                        updateFailed = true;
                        console.error(result.reason);
                    }
                }

                webstore.cart = [];
                webstore.submittingOrder = false;
                if (updateFailed) {
                    alert('Order submitted, but lesson spaces could not be updated.');
                } else {
                    alert('Order submitted!');
                }
            }).catch(function(error) {
                webstore.submittingOrder = false;
                console.error(error);
                alert('Could not confirm the order.');
            });
        }
    },
    computed: {
        cartItemCount: function() {
            return this.cart.length;
        },
        cartLessons: function() {
            let lessonsInCart = [];
            for (let id of this.cart) {
                let lesson = this.lessons.find(lesson => lesson.id === id);
                if (lesson && !lessonsInCart.includes(lesson)) {
                    lessonsInCart.push(lesson);
                }
            }
            return lessonsInCart;
        },
        cartTotal: function() {
            let total = 0;
            for (let lesson of this.cartLessons) {
                let quantity = this.cartCount(lesson.id);
                total += lesson.price * quantity;
            }
            return total;
        },
        sortedLessons: function() {
            let lessonList = this.lessons;
            if (this.searchText.trim() !== '') {
                lessonList = this.searchResults || [];
            }
            // Keep the lessons assigned to the selected teacher
            let teacher = this.teachers.find(teacher => teacher.id === this.selectedTeacherId);
            if (teacher) {
                lessonList = lessonList.filter(lesson => teacher.lessonIDs.includes(lesson.id));
            }
            // Sort a copy so the lesson list from the server keeps its order
            return lessonList.slice().sort(this.compareLessons);
        },
        canCheckout: function() {
            return !this.submittingOrder && this.cartItemCount > 0 &&
                /^[A-Za-z]+$/.test(this.order.firstName) &&
                /^[A-Za-z]+$/.test(this.order.lastName) &&
                /^[0-9]+$/.test(this.order.phone);
        }
    }
});