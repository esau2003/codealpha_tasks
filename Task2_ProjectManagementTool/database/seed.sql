-- Demo data. All demo accounts use the password: Demo@12345
-- Dates are relative to the day you import this file, so the dashboard always looks current.
USE codealpha_pm;

INSERT INTO users (id,name,email,password_hash) VALUES
(1,'Grace Nakato','grace@teamtrack.test','$2b$10$w4pFo/wBhrl8kdV4si7IJe4cLI94mgKKCUMjqJbr9.RsVEFr4p9ca'),
(2,'Brian Okello','brian@teamtrack.test','$2b$10$w4pFo/wBhrl8kdV4si7IJe4cLI94mgKKCUMjqJbr9.RsVEFr4p9ca'),
(3,'Sarah Namukasa','sarah@teamtrack.test','$2b$10$w4pFo/wBhrl8kdV4si7IJe4cLI94mgKKCUMjqJbr9.RsVEFr4p9ca');

INSERT INTO projects (id,owner_id,name,description,status,deadline) VALUES
(1,1,'Website Redesign','Redesign the company website with a new look, faster pages and a mobile-first layout.','active',CURDATE() + INTERVAL 30 DAY),
(2,2,'Mobile App Launch','Prepare and launch the customer mobile app on Android and iOS.','active',CURDATE() + INTERVAL 14 DAY),
(3,1,'Office Network Upgrade','Replace the office router and switches and improve Wi-Fi coverage.','on_hold',NULL);

INSERT INTO project_members (project_id,user_id,role) VALUES (1,1,'owner'),(1,2,'member'),(1,3,'member'),(2,2,'owner'),(2,1,'member'),(3,1,'owner');

INSERT INTO tasks (project_id,created_by,assignee_id,title,description,priority,status,due_date,completed_at) VALUES
(1,1,2,'Collect requirements from stakeholders','Interview each department and list what the new site must do.','high','completed',CURDATE() + INTERVAL -12 DAY,NOW()),
(1,1,3,'Design homepage wireframes','Low-fidelity wireframes for the homepage and product pages.','high','completed',CURDATE() + INTERVAL -6 DAY,NOW()),
(1,1,3,'Create the visual style guide','Colours, typography and button styles.','medium','in_progress',CURDATE() + INTERVAL 3 DAY,NULL),
(1,1,2,'Build responsive navigation','Navigation bar that works on phones and desktops.','high','in_progress',CURDATE() + INTERVAL 5 DAY,NULL),
(1,2,1,'Write copy for the About page','Short company story and team section.','low','pending',CURDATE() + INTERVAL 10 DAY,NULL),
(1,1,2,'Set up the staging server','Deploy a test copy so the team can review changes.','medium','pending',CURDATE() + INTERVAL -2 DAY,NULL),
(1,1,NULL,'Plan the content migration','Decide which old pages to keep, merge or delete.','medium','pending',NULL,NULL),
(2,2,1,'Finalise app store listing','Screenshots, description and keywords.','high','in_progress',CURDATE() + INTERVAL 4 DAY,NULL),
(2,2,2,'Fix login screen bug on Android','Keyboard hides the password field on small phones.','high','pending',CURDATE() + INTERVAL 1 DAY,NULL),
(2,2,1,'Run beta test with 20 users','Collect feedback and crash reports.','medium','pending',CURDATE() + INTERVAL 8 DAY,NULL),
(2,2,2,'Prepare launch announcement','Email and social media posts.','low','completed',CURDATE() + INTERVAL -3 DAY,NOW()),
(3,1,1,'Survey current network equipment','List routers, switches and cable runs.','medium','completed',CURDATE() + INTERVAL -20 DAY,NOW()),
(3,1,NULL,'Get supplier quotations','Request quotes from three suppliers.','medium','pending',NULL,NULL);
