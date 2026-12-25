-- Who teaches: names, bios and photos on the landing page. Safe to run again.
-- Same order in every field. A bio's first line is its headline; an empty line separates the two people.
-- Photos are public/teachers/<name>.webp. Names and bios can be edited later in the app: Settings.
update public.site_settings set
  teacher_name = 'Ahmed Mohsen, Abdelrahman Abdelrassoul',
  photo_key = 'ahmed-mohsen,abdelrahman-abdelrassoul',
  bio_ar = $bio$علم البيانات والذكاء الاصطناعي
طالب في السنة النهائية في كلية CSAI (علوم الحاسب والذكاء الاصطناعي) بجامعة زويل.
تخصصه هو نفسه وحدات البيانات والتوقّع والشبكات العصبية في المنهج: إزاي الأرقام بتتحول لقرار، وإزاي الموديل بيتعلم من الأمثلة.

هندسة البرمجيات، وتخصص فرعي في علم البيانات والذكاء الاصطناعي
طالب في السنة النهائية في كلية CSAI (علوم الحاسب والذكاء الاصطناعي) بجامعة زويل.
تخصصه بيغطي وحدات الويب وقواعد البيانات في المنهج: إزاي التطبيق بيتبني من أول فكرة لحد ما يشتغل عند الناس.$bio$,
  bio_en = $bio$Data Science and AI
Senior student at CSAI, the School of Computational Sciences and Artificial Intelligence at Zewail City.
His major is the curriculum's own units on data, prediction and neural networks: how numbers become a decision, and how a model learns from examples.

Software Engineering, with a minor in Data Science and AI
Senior student at CSAI, the School of Computational Sciences and Artificial Intelligence at Zewail City.
His major covers the curriculum's web and database units: how an app is built, from the first idea until people use it.$bio$
where id = true
returning teacher_name, photo_key;
